const assert = require("node:assert/strict");
const test = require("node:test");

const {
  availableMonths,
  budgetStatus,
  cashflowProjection,
  categoryTotals,
  createTransaction,
  defaultBudgets,
  filterTransactions,
  fromCSV,
  inferCategory,
  monthlySummary,
  monthlyTrend,
  recurringTransactions,
  toCSV
} = require("../src/financeCore");

test("createTransaction normalizes values and infers category", () => {
  const transaction = createTransaction({
    date: "2026-04-12",
    description: " Grocery Market ",
    amount: "-42.359",
    account: " Credit Card "
  });

  assert.equal(transaction.date, "2026-04-12");
  assert.equal(transaction.description, "Grocery Market");
  assert.equal(transaction.amount, -42.36);
  assert.equal(transaction.category, "Food");
  assert.equal(transaction.account, "Credit Card");
});

test("createTransaction rejects incomplete rows", () => {
  assert.throws(
    () => createTransaction({ date: "2026-04-12", amount: -12 }),
    /Date, description, and amount are required/
  );
});

test("inferCategory maps common descriptions", () => {
  assert.equal(inferCategory("Payroll Direct Deposit", 5000), "Income");
  assert.equal(inferCategory("Netflix", -22), "Entertainment");
  assert.equal(inferCategory("Unknown Merchant", -15), "Other");
});

test("availableMonths returns newest month first", () => {
  const transactions = [
    createTransaction({ date: "2026-02-01", description: "Salary", amount: 100 }),
    createTransaction({ date: "2026-04-01", description: "Salary", amount: 100 }),
    createTransaction({ date: "2026-03-01", description: "Salary", amount: 100 })
  ];

  assert.deepEqual(availableMonths(transactions), ["2026-04", "2026-03", "2026-02"]);
});

test("monthlySummary calculates income, expenses, net, and savings rate", () => {
  const transactions = [
    createTransaction({ date: "2026-04-01", description: "Payroll", amount: 5000 }),
    createTransaction({ date: "2026-04-02", description: "Rent", amount: -2000 }),
    createTransaction({ date: "2026-04-03", description: "Transfer to Savings", amount: -500 }),
    createTransaction({ date: "2026-03-03", description: "Rent", amount: -2000 })
  ];

  const summary = monthlySummary(transactions, "2026-04");

  assert.equal(summary.income, 5000);
  assert.equal(summary.expenses, 2500);
  assert.equal(summary.net, 2500);
  assert.equal(summary.savings, 500);
  assert.equal(summary.savingsRate, 10);
});

test("categoryTotals groups only expenses for the selected month", () => {
  const transactions = [
    createTransaction({ date: "2026-04-01", description: "Payroll", amount: 5000 }),
    createTransaction({ date: "2026-04-02", description: "Grocery Market", amount: -50 }),
    createTransaction({ date: "2026-04-03", description: "Restaurant", amount: -75 }),
    createTransaction({ date: "2026-03-03", description: "Restaurant", amount: -80 })
  ];

  assert.deepEqual(categoryTotals(transactions, "2026-04")[0], { category: "Food", amount: 125 });
});

test("budgetStatus reports remaining and over-budget categories", () => {
  const transactions = [
    createTransaction({ date: "2026-04-02", description: "Grocery Market", amount: -300 }),
    createTransaction({ date: "2026-04-03", description: "Restaurant", amount: -275 })
  ];
  const budgets = [{ category: "Food", limit: 500 }];

  const [food] = budgetStatus(transactions, budgets, "2026-04");

  assert.equal(food.spent, 575);
  assert.equal(food.remaining, -75);
  assert.equal(food.used, 115);
});

test("filterTransactions searches description and filters category", () => {
  const transactions = [
    createTransaction({ date: "2026-04-01", description: "Grocery Market", amount: -50 }),
    createTransaction({ date: "2026-04-02", description: "Netflix", amount: -22 })
  ];

  const results = filterTransactions(transactions, {
    search: "net",
    month: "2026-04",
    category: "Entertainment"
  });

  assert.equal(results.length, 1);
  assert.equal(results[0].description, "Netflix");
});

test("monthlyTrend returns chronological cashflow points", () => {
  const transactions = [
    createTransaction({ date: "2026-03-01", description: "Payroll", amount: 1000 }),
    createTransaction({ date: "2026-03-02", description: "Rent", amount: -500 }),
    createTransaction({ date: "2026-04-01", description: "Payroll", amount: 1200 })
  ];

  const trend = monthlyTrend(transactions);

  assert.equal(trend[0].month, "2026-03");
  assert.equal(trend[1].month, "2026-04");
  assert.equal(trend[0].net, 500);
});

test("recurringTransactions detects repeated normalized descriptions", () => {
  const transactions = [
    createTransaction({ date: "2026-03-01", description: "Rent #123", amount: -2000 }),
    createTransaction({ date: "2026-04-01", description: "Rent #456", amount: -2000 })
  ];

  const recurring = recurringTransactions(transactions);

  assert.equal(recurring.length, 1);
  assert.equal(recurring[0].average, 2000);
});

test("CSV export and import round-trip quoted descriptions", () => {
  const transactions = [
    createTransaction({
      date: "2026-04-01",
      description: "Comma, Cafe",
      amount: -12.5,
      category: "Food",
      account: "Credit Card",
      notes: 'Asked for "receipt"'
    })
  ];

  const imported = fromCSV(toCSV(transactions));

  assert.equal(imported.length, 1);
  assert.equal(imported[0].description, "Comma, Cafe");
  assert.equal(imported[0].notes, 'Asked for "receipt"');
});

test("cashflowProjection returns budget variance", () => {
  const transactions = [
    createTransaction({ date: "2026-03-01", description: "Payroll", amount: 3000 }),
    createTransaction({ date: "2026-03-02", description: "Rent", amount: -1000 })
  ];

  const projection = cashflowProjection(transactions, defaultBudgets, "2026-03");

  assert.ok(Number.isFinite(projection.projectedExpenses));
  assert.ok(Number.isFinite(projection.projectedNet));
  assert.ok(Number.isFinite(projection.budgetVariance));
});

(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.FinanceCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  const CATEGORIES = [
    "Income",
    "Housing",
    "Food",
    "Transportation",
    "Utilities",
    "Health",
    "Entertainment",
    "Shopping",
    "Debt",
    "Savings",
    "Other"
  ];

  const CATEGORY_RULES = [
    { category: "Income", keywords: ["payroll", "salary", "direct deposit", "freelance", "client payment", "bonus"] },
    { category: "Housing", keywords: ["rent", "mortgage", "apartment", "property management"] },
    { category: "Food", keywords: ["grocery", "restaurant", "coffee", "doordash", "ubereats", "market", "cafe"] },
    { category: "Transportation", keywords: ["gas", "fuel", "uber", "lyft", "metro", "parking", "transit"] },
    { category: "Utilities", keywords: ["electric", "water", "internet", "phone", "utility", "wifi"] },
    { category: "Health", keywords: ["pharmacy", "doctor", "dental", "clinic", "insurance", "medical"] },
    { category: "Entertainment", keywords: ["netflix", "spotify", "movie", "concert", "game", "hulu", "theater"] },
    { category: "Shopping", keywords: ["amazon", "target", "walmart", "clothing", "store", "best buy"] },
    { category: "Debt", keywords: ["credit card payment", "loan", "student loan", "debt", "capital one"] },
    { category: "Savings", keywords: ["savings", "investment", "brokerage", "roth", "transfer to savings"] }
  ];

  const defaultBudgets = [
    { category: "Housing", limit: 2200 },
    { category: "Food", limit: 650 },
    { category: "Transportation", limit: 360 },
    { category: "Utilities", limit: 320 },
    { category: "Health", limit: 240 },
    { category: "Entertainment", limit: 180 },
    { category: "Shopping", limit: 420 },
    { category: "Debt", limit: 500 },
    { category: "Savings", limit: 900 },
    { category: "Other", limit: 250 }
  ];

  const seedTransactions = [
    tx("2026-04-02", "Payroll Direct Deposit", 5200, "Income", "Checking"),
    tx("2026-04-03", "Rent - Parkside Apartments", -2100, "Housing", "Checking"),
    tx("2026-04-04", "Grocery Market", -142.36, "Food", "Credit Card"),
    tx("2026-04-05", "Shell Fuel", -58.14, "Transportation", "Credit Card"),
    tx("2026-04-06", "Electric Utility", -126.8, "Utilities", "Checking"),
    tx("2026-04-07", "Transfer to Savings", -600, "Savings", "Checking"),
    tx("2026-04-08", "Netflix", -22.99, "Entertainment", "Credit Card"),
    tx("2026-04-09", "Amazon Marketplace", -91.42, "Shopping", "Credit Card"),
    tx("2026-04-11", "Coffee House", -8.75, "Food", "Credit Card"),
    tx("2026-04-12", "Dental Clinic", -84.5, "Health", "Credit Card"),
    tx("2026-04-13", "Lyft Ride", -31.2, "Transportation", "Credit Card"),
    tx("2026-04-14", "Phone Bill", -88, "Utilities", "Checking"),
    tx("2026-04-15", "Freelance Client Payment", 900, "Income", "Checking"),
    tx("2026-04-16", "Restaurant", -76.3, "Food", "Credit Card"),
    tx("2026-04-17", "Credit Card Payment", -350, "Debt", "Checking"),
    tx("2026-03-02", "Payroll Direct Deposit", 5200, "Income", "Checking"),
    tx("2026-03-03", "Rent - Parkside Apartments", -2100, "Housing", "Checking"),
    tx("2026-03-05", "Grocery Market", -163.19, "Food", "Credit Card"),
    tx("2026-03-07", "Internet Provider", -79.99, "Utilities", "Checking"),
    tx("2026-03-08", "Target", -118.44, "Shopping", "Credit Card"),
    tx("2026-03-11", "Gas Station", -62.77, "Transportation", "Credit Card"),
    tx("2026-03-15", "Transfer to Savings", -750, "Savings", "Checking"),
    tx("2026-03-18", "Spotify", -11.99, "Entertainment", "Credit Card"),
    tx("2026-03-20", "Student Loan", -260, "Debt", "Checking"),
    tx("2026-02-02", "Payroll Direct Deposit", 5200, "Income", "Checking"),
    tx("2026-02-03", "Rent - Parkside Apartments", -2100, "Housing", "Checking"),
    tx("2026-02-06", "Grocery Market", -155.82, "Food", "Credit Card"),
    tx("2026-02-09", "Water Utility", -54.12, "Utilities", "Checking"),
    tx("2026-02-12", "Movie Theater", -38, "Entertainment", "Credit Card"),
    tx("2026-02-13", "Amazon Marketplace", -212.1, "Shopping", "Credit Card"),
    tx("2026-02-15", "Transfer to Savings", -700, "Savings", "Checking"),
    tx("2026-02-18", "Pharmacy", -32.4, "Health", "Credit Card"),
    tx("2026-02-21", "Metro Transit", -44, "Transportation", "Credit Card")
  ];

  function tx(date, description, amount, category, account) {
    return normalizeTransaction({
      id: makeId("seed"),
      date,
      description,
      amount,
      category,
      account,
      notes: ""
    });
  }

  function makeId(prefix = "txn") {
    const random = Math.random().toString(36).slice(2, 8);
    return `${prefix}-${Date.now().toString(36)}-${random}`;
  }

  function normalizeTransaction(input) {
    const amount = Number(input.amount);
    const category = CATEGORIES.includes(input.category) ? input.category : inferCategory(input.description, amount);

    return {
      id: input.id || makeId(),
      date: cleanDate(input.date),
      description: cleanText(input.description),
      amount: Number.isFinite(amount) ? roundCurrency(amount) : 0,
      category,
      account: cleanText(input.account) || "Checking",
      notes: cleanText(input.notes)
    };
  }

  function createTransaction(input) {
    const transaction = normalizeTransaction(input);
    if (!transaction.date || !transaction.description || !transaction.amount) {
      throw new Error("Date, description, and amount are required.");
    }
    return {
      ...transaction,
      id: input.id || makeId()
    };
  }

  function inferCategory(description, amount = 0) {
    const text = cleanText(description).toLowerCase();
    const matched = CATEGORY_RULES.find((rule) => rule.keywords.some((keyword) => text.includes(keyword)));
    if (matched) return matched.category;
    if (Number(amount) > 0) return "Income";
    return "Other";
  }

  function normalizeBudget(input) {
    return {
      category: CATEGORIES.includes(input.category) && input.category !== "Income" ? input.category : "Other",
      limit: Math.max(0, Number(input.limit) || 0)
    };
  }

  function monthKey(dateString) {
    return cleanDate(dateString).slice(0, 7);
  }

  function availableMonths(transactions) {
    return Array.from(new Set(transactions.map((transaction) => monthKey(transaction.date)).filter(Boolean)))
      .sort()
      .reverse();
  }

  function filterTransactions(transactions, filters) {
    const query = cleanText(filters.search).toLowerCase();
    const month = filters.month || "all";
    const category = filters.category || "all";

    return transactions.filter((transaction) => {
      const matchesMonth = month === "all" || monthKey(transaction.date) === month;
      const matchesCategory = category === "all" || transaction.category === category;
      const haystack = [
        transaction.description,
        transaction.category,
        transaction.account,
        transaction.notes
      ].join(" ").toLowerCase();

      return matchesMonth && matchesCategory && (!query || haystack.includes(query));
    });
  }

  function monthlySummary(transactions, month) {
    const scoped = month && month !== "all"
      ? transactions.filter((transaction) => monthKey(transaction.date) === month)
      : transactions;
    const income = scoped.filter((transaction) => transaction.amount > 0).reduce(sumAmounts, 0);
    const expenses = scoped.filter((transaction) => transaction.amount < 0).reduce(sumAbsAmounts, 0);
    const savings = scoped
      .filter((transaction) => transaction.category === "Savings")
      .reduce(sumAbsAmounts, 0);

    return {
      income: roundCurrency(income),
      expenses: roundCurrency(expenses),
      net: roundCurrency(income - expenses),
      savings: roundCurrency(savings),
      savingsRate: income ? Math.round((savings / income) * 100) : 0,
      transactionCount: scoped.length
    };
  }

  function categoryTotals(transactions, month) {
    const scoped = transactions.filter((transaction) => transaction.amount < 0 && (!month || month === "all" || monthKey(transaction.date) === month));
    const totals = scoped.reduce((acc, transaction) => {
      acc[transaction.category] = (acc[transaction.category] || 0) + Math.abs(transaction.amount);
      return acc;
    }, {});

    return Object.entries(totals)
      .map(([category, amount]) => ({ category, amount: roundCurrency(amount) }))
      .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category));
  }

  function budgetStatus(transactions, budgets, month) {
    const totals = categoryTotals(transactions, month);
    const spendingByCategory = new Map(totals.map((item) => [item.category, item.amount]));

    return budgets.map(normalizeBudget).map((budget) => {
      const spent = spendingByCategory.get(budget.category) || 0;
      const remaining = budget.limit - spent;
      const used = budget.limit ? Math.round((spent / budget.limit) * 100) : 0;
      return {
        category: budget.category,
        limit: budget.limit,
        spent: roundCurrency(spent),
        remaining: roundCurrency(remaining),
        used
      };
    });
  }

  function monthlyTrend(transactions) {
    const months = availableMonths(transactions).reverse();
    return months.map((month) => {
      const summary = monthlySummary(transactions, month);
      return {
        month,
        income: summary.income,
        expenses: summary.expenses,
        net: summary.net
      };
    });
  }

  function recurringTransactions(transactions) {
    const groups = transactions.reduce((acc, transaction) => {
      const key = normalizeDescription(transaction.description);
      if (!acc[key]) acc[key] = [];
      acc[key].push(transaction);
      return acc;
    }, {});

    return Object.values(groups)
      .filter((group) => group.length >= 2)
      .map((group) => {
        const latest = group.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
        const average = group.reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0) / group.length;
        return {
          description: latest.description,
          category: latest.category,
          average: roundCurrency(average),
          count: group.length
        };
      })
      .sort((a, b) => b.average - a.average);
  }

  function cashflowProjection(transactions, budgets, month) {
    const summary = monthlySummary(transactions, month);
    const daysElapsed = daysElapsedInMonth(month);
    const daysInMonth = totalDaysInMonth(month);
    const spendPace = daysElapsed ? summary.expenses / daysElapsed : summary.expenses;
    const projectedExpenses = roundCurrency(spendPace * daysInMonth);
    const averageIncome = averageMonthlyIncome(transactions);
    const budgetedExpenses = budgets.reduce((sum, budget) => sum + Number(budget.limit || 0), 0);

    return {
      projectedExpenses,
      projectedNet: roundCurrency(averageIncome - projectedExpenses),
      budgetedExpenses: roundCurrency(budgetedExpenses),
      budgetVariance: roundCurrency(budgetedExpenses - projectedExpenses)
    };
  }

  function averageMonthlyIncome(transactions) {
    const months = availableMonths(transactions);
    if (!months.length) return 0;
    const totalIncome = months.reduce((sum, month) => sum + monthlySummary(transactions, month).income, 0);
    return roundCurrency(totalIncome / months.length);
  }

  function toCSV(transactions) {
    const columns = ["date", "description", "amount", "category", "account", "notes"];
    const rows = transactions.map((transaction) =>
      columns.map((column) => escapeCSV(transaction[column])).join(",")
    );

    return [columns.join(","), ...rows].join("\n");
  }

  function fromCSV(csv) {
    const rows = parseCSV(csv);
    if (!rows.length) return [];
    const [headers, ...records] = rows;
    const columns = headers.map((header) => cleanText(header).toLowerCase());

    return records
      .filter((record) => record.some((cell) => cleanText(cell)))
      .map((record) => {
        const entry = {};
        columns.forEach((column, index) => {
          entry[column] = record[index] || "";
        });

        return normalizeTransaction({
          date: entry.date,
          description: entry.description || entry.name || entry.memo,
          amount: entry.amount,
          category: entry.category,
          account: entry.account,
          notes: entry.notes
        });
      });
  }

  function parseCSV(csv) {
    const rows = [];
    let row = [];
    let cell = "";
    let insideQuote = false;

    for (let index = 0; index < csv.length; index += 1) {
      const char = csv[index];
      const next = csv[index + 1];

      if (char === '"' && insideQuote && next === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        insideQuote = !insideQuote;
      } else if (char === "," && !insideQuote) {
        row.push(cell);
        cell = "";
      } else if ((char === "\n" || char === "\r") && !insideQuote) {
        if (char === "\r" && next === "\n") index += 1;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += char;
      }
    }

    if (cell || row.length) {
      row.push(cell);
      rows.push(row);
    }

    return rows;
  }

  function daysElapsedInMonth(month) {
    const today = new Date();
    const currentMonth = today.toISOString().slice(0, 7);
    if (month !== currentMonth) return totalDaysInMonth(month);
    return today.getDate();
  }

  function totalDaysInMonth(month) {
    const [year, monthIndex] = String(month || new Date().toISOString().slice(0, 7)).split("-").map(Number);
    return new Date(year, monthIndex, 0).getDate();
  }

  function normalizeDescription(description) {
    return cleanText(description)
      .toLowerCase()
      .replace(/\d+/g, "")
      .replace(/[^a-z\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function sumAmounts(sum, transaction) {
    return sum + transaction.amount;
  }

  function sumAbsAmounts(sum, transaction) {
    return sum + Math.abs(transaction.amount);
  }

  function cleanDate(value) {
    const date = cleanText(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "";
  }

  function cleanText(value) {
    return String(value || "").trim();
  }

  function roundCurrency(value) {
    return Math.round((Number(value) || 0) * 100) / 100;
  }

  function escapeCSV(value) {
    const text = String(value ?? "");
    if (/[",\n]/.test(text)) {
      return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
  }

  return {
    CATEGORIES,
    defaultBudgets,
    seedTransactions,
    normalizeTransaction,
    createTransaction,
    inferCategory,
    normalizeBudget,
    availableMonths,
    filterTransactions,
    monthlySummary,
    categoryTotals,
    budgetStatus,
    monthlyTrend,
    recurringTransactions,
    cashflowProjection,
    toCSV,
    fromCSV
  };
});

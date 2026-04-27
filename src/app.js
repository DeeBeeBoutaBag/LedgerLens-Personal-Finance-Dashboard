(function () {
  const {
    CATEGORIES,
    defaultBudgets,
    seedTransactions,
    createTransaction,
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
  } = window.FinanceCore;

  const TRANSACTION_STORAGE_KEY = "finance-dashboard:transactions";
  const BUDGET_STORAGE_KEY = "finance-dashboard:budgets";

  const state = {
    transactions: loadTransactions(),
    budgets: loadBudgets(),
    filters: {
      search: "",
      month: "",
      category: "all"
    }
  };

  const elements = {};
  const moneyFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  });

  const exactMoneyFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  });

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    cacheElements();
    fillSelects();
    bindEvents();
    state.filters.month = availableMonths(state.transactions)[0] || new Date().toISOString().slice(0, 7);
    render();
  }

  function cacheElements() {
    elements.monthFilter = document.querySelector("#monthFilter");
    elements.categoryFilter = document.querySelector("#categoryFilter");
    elements.searchInput = document.querySelector("#searchInput");
    elements.summaryGrid = document.querySelector("#summaryGrid");
    elements.spendingPanel = document.querySelector("#spendingPanel");
    elements.budgetPanel = document.querySelector("#budgetPanel");
    elements.trendPanel = document.querySelector("#trendPanel");
    elements.recurringPanel = document.querySelector("#recurringPanel");
    elements.transactionTable = document.querySelector("#transactionTable tbody");
    elements.emptyState = document.querySelector("#emptyState");
    elements.addTransactionButton = document.querySelector("#addTransactionButton");
    elements.importButton = document.querySelector("#importButton");
    elements.exportButton = document.querySelector("#exportButton");
    elements.importFile = document.querySelector("#importFile");
    elements.resetButton = document.querySelector("#resetButton");
    elements.transactionDialog = document.querySelector("#transactionDialog");
    elements.transactionForm = document.querySelector("#transactionForm");
    elements.closeDialog = document.querySelector("#closeDialog");
    elements.cancelButton = document.querySelector("#cancelButton");
    elements.toast = document.querySelector("#toast");
  }

  function fillSelects() {
    elements.categoryFilter.innerHTML = [
      '<option value="all">All categories</option>',
      ...CATEGORIES.map((category) => `<option value="${category}">${category}</option>`)
    ].join("");

    const formCategory = elements.transactionForm.querySelector('[name="category"]');
    formCategory.innerHTML = CATEGORIES.map((category) => `<option value="${category}">${category}</option>`).join("");
  }

  function bindEvents() {
    elements.monthFilter.addEventListener("change", (event) => {
      state.filters.month = event.target.value;
      render();
    });

    elements.categoryFilter.addEventListener("change", (event) => {
      state.filters.category = event.target.value;
      render();
    });

    elements.searchInput.addEventListener("input", (event) => {
      state.filters.search = event.target.value;
      render();
    });

    elements.addTransactionButton.addEventListener("click", openTransactionDialog);
    elements.closeDialog.addEventListener("click", closeTransactionDialog);
    elements.cancelButton.addEventListener("click", closeTransactionDialog);
    elements.transactionForm.addEventListener("submit", addTransaction);
    elements.importButton.addEventListener("click", () => elements.importFile.click());
    elements.importFile.addEventListener("change", importTransactions);
    elements.exportButton.addEventListener("click", exportTransactions);
    elements.resetButton.addEventListener("click", resetDemoData);
  }

  function render() {
    renderMonthOptions();
    renderSummary();
    renderSpending();
    renderBudgets();
    renderTrend();
    renderRecurring();
    renderTransactions();
  }

  function renderMonthOptions() {
    const months = availableMonths(state.transactions);
    if (!months.includes(state.filters.month)) {
      state.filters.month = months[0] || new Date().toISOString().slice(0, 7);
    }

    elements.monthFilter.innerHTML = months
      .map((month) => `<option value="${month}" ${month === state.filters.month ? "selected" : ""}>${formatMonth(month)}</option>`)
      .join("");
  }

  function renderSummary() {
    const summary = monthlySummary(state.transactions, state.filters.month);
    const projection = cashflowProjection(state.transactions, state.budgets, state.filters.month);
    const cards = [
      { label: "Income", value: moneyFormatter.format(summary.income), detail: `${summary.transactionCount} transactions` },
      { label: "Spending", value: moneyFormatter.format(summary.expenses), detail: `${summary.savingsRate}% saved` },
      { label: "Net Cashflow", value: moneyFormatter.format(summary.net), detail: "income minus spending" },
      { label: "Projected Net", value: moneyFormatter.format(projection.projectedNet), detail: `${moneyFormatter.format(projection.budgetVariance)} vs budget` }
    ];

    elements.summaryGrid.innerHTML = cards
      .map(
        (card) => `
          <section class="summary-card">
            <span>${card.label}</span>
            <strong class="${card.value.includes("-") ? "negative" : ""}">${card.value}</strong>
            <small>${card.detail}</small>
          </section>
        `
      )
      .join("");
  }

  function renderSpending() {
    const totals = categoryTotals(state.transactions, state.filters.month).filter((item) => item.category !== "Savings");
    const maxAmount = Math.max(1, ...totals.map((item) => item.amount));

    elements.spendingPanel.innerHTML = `
      <div class="panel-heading">
        <h2>Spending</h2>
        <span>${formatMonth(state.filters.month)}</span>
      </div>
      <div class="bar-stack">
        ${totals.map((item) => barRow(item.category, item.amount, maxAmount, "spend-fill")).join("") || '<p class="empty-copy">No spending this month.</p>'}
      </div>
    `;
  }

  function renderBudgets() {
    const statuses = budgetStatus(state.transactions, state.budgets, state.filters.month);

    elements.budgetPanel.innerHTML = `
      <div class="panel-heading">
        <h2>Budgets</h2>
        <span>Edit limits</span>
      </div>
      <div class="budget-list">
        ${statuses.map(renderBudgetRow).join("")}
      </div>
    `;

    elements.budgetPanel.querySelectorAll("[data-budget-category]").forEach((input) => {
      input.addEventListener("change", () => {
        updateBudget(input.dataset.budgetCategory, input.value);
      });
    });
  }

  function renderBudgetRow(item) {
    const used = Math.min(item.used, 140);
    const statusClass = item.used >= 100 ? "is-over" : item.used >= 85 ? "is-near" : "";

    return `
      <article class="budget-row ${statusClass}">
        <div class="budget-topline">
          <strong>${item.category}</strong>
          <span>${moneyFormatter.format(item.spent)} / ${moneyFormatter.format(item.limit)}</span>
        </div>
        <div class="budget-track">
          <div class="budget-fill" style="width: ${used}%"></div>
        </div>
        <div class="budget-bottomline">
          <small>${item.remaining >= 0 ? moneyFormatter.format(item.remaining) + " left" : moneyFormatter.format(Math.abs(item.remaining)) + " over"}</small>
          <label>
            <span>Limit</span>
            <input data-budget-category="${item.category}" type="number" min="0" step="10" value="${item.limit}">
          </label>
        </div>
      </article>
    `;
  }

  function renderTrend() {
    const trend = monthlyTrend(state.transactions);
    const maxValue = Math.max(1, ...trend.flatMap((item) => [item.income, item.expenses]));

    elements.trendPanel.innerHTML = `
      <div class="panel-heading">
        <h2>Cashflow Trend</h2>
        <span>${trend.length} months</span>
      </div>
      <div class="trend-chart">
        ${trend.map((item) => {
          const incomeHeight = Math.max(4, (item.income / maxValue) * 100);
          const expenseHeight = Math.max(4, (item.expenses / maxValue) * 100);
          return `
            <div class="trend-month">
              <div class="trend-bars">
                <span class="income-bar" style="height: ${incomeHeight}%"></span>
                <span class="expense-bar" style="height: ${expenseHeight}%"></span>
              </div>
              <strong>${shortMonth(item.month)}</strong>
            </div>
          `;
        }).join("")}
      </div>
      <div class="chart-legend">
        <span><i class="income-dot"></i>Income</span>
        <span><i class="expense-dot"></i>Spending</span>
      </div>
    `;
  }

  function renderRecurring() {
    const recurring = recurringTransactions(state.transactions).slice(0, 6);

    elements.recurringPanel.innerHTML = `
      <div class="panel-heading">
        <h2>Recurring</h2>
        <span>${recurring.length} detected</span>
      </div>
      <div class="recurring-list">
        ${recurring.map((item) => `
          <article>
            <div>
              <strong>${escapeHTML(item.description)}</strong>
              <small>${escapeHTML(item.category)} · ${item.count} times</small>
            </div>
            <span>${moneyFormatter.format(item.average)}</span>
          </article>
        `).join("") || '<p class="empty-copy">No recurring transactions yet.</p>'}
      </div>
    `;
  }

  function renderTransactions() {
    const transactions = filterTransactions(state.transactions, state.filters).sort((a, b) => b.date.localeCompare(a.date));
    elements.emptyState.hidden = transactions.length > 0;

    elements.transactionTable.innerHTML = transactions
      .map(
        (transaction) => `
          <tr>
            <td>${formatDate(transaction.date)}</td>
            <td>
              <strong>${escapeHTML(transaction.description)}</strong>
              <span>${escapeHTML(transaction.account)}</span>
            </td>
            <td><span class="category-pill">${escapeHTML(transaction.category)}</span></td>
            <td class="amount-cell ${transaction.amount < 0 ? "expense" : "income"}">${exactMoneyFormatter.format(transaction.amount)}</td>
          </tr>
        `
      )
      .join("");
  }

  function barRow(label, amount, maxAmount, className) {
    return `
      <div class="bar-row">
        <span>${escapeHTML(label)}</span>
        <div class="bar-track"><div class="${className}" style="width: ${(amount / maxAmount) * 100}%"></div></div>
        <strong>${moneyFormatter.format(amount)}</strong>
      </div>
    `;
  }

  function updateBudget(category, limit) {
    state.budgets = state.budgets.map((budget) =>
      budget.category === category ? { ...budget, limit: Math.max(0, Number(limit) || 0) } : budget
    );
    persistBudgets();
    render();
    showToast("Budget updated");
  }

  function openTransactionDialog() {
    elements.transactionForm.reset();
    elements.transactionForm.elements.date.value = new Date().toISOString().slice(0, 10);
    elements.transactionForm.elements.category.value = "Other";
    if (typeof elements.transactionDialog.showModal === "function") {
      elements.transactionDialog.showModal();
    } else {
      elements.transactionDialog.setAttribute("open", "");
    }
  }

  function closeTransactionDialog() {
    elements.transactionDialog.close();
  }

  function addTransaction(event) {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(elements.transactionForm).entries());

    try {
      const transaction = createTransaction(payload);
      state.transactions = [transaction, ...state.transactions];
      persistTransactions();
      closeTransactionDialog();
      render();
      showToast("Transaction added");
    } catch (error) {
      showToast(error.message);
    }
  }

  function importTransactions(event) {
    const [file] = event.target.files;
    if (!file) return;

    const reader = new FileReader();
    reader.addEventListener("load", () => {
      try {
        const imported = fromCSV(String(reader.result || ""));
        state.transactions = [...imported, ...state.transactions];
        persistTransactions();
        render();
        showToast(`${imported.length} transaction${imported.length === 1 ? "" : "s"} imported`);
      } catch (error) {
        showToast("Import failed");
      } finally {
        elements.importFile.value = "";
      }
    });
    reader.readAsText(file);
  }

  function exportTransactions() {
    const csv = toCSV(state.transactions);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `finance-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("CSV exported");
  }

  function resetDemoData() {
    const confirmed = window.confirm("Reset dashboard to the demo data?");
    if (!confirmed) return;
    state.transactions = seedTransactions;
    state.budgets = defaultBudgets;
    persistTransactions();
    persistBudgets();
    render();
    showToast("Demo data restored");
  }

  function loadTransactions() {
    try {
      const raw = localStorage.getItem(TRANSACTION_STORAGE_KEY);
      if (!raw) return seedTransactions;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : seedTransactions;
    } catch (error) {
      return seedTransactions;
    }
  }

  function loadBudgets() {
    try {
      const raw = localStorage.getItem(BUDGET_STORAGE_KEY);
      if (!raw) return defaultBudgets;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : defaultBudgets;
    } catch (error) {
      return defaultBudgets;
    }
  }

  function persistTransactions() {
    localStorage.setItem(TRANSACTION_STORAGE_KEY, JSON.stringify(state.transactions));
  }

  function persistBudgets() {
    localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(state.budgets));
  }

  function formatMonth(month) {
    const [year, monthNumber] = month.split("-");
    return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date(Number(year), Number(monthNumber) - 1, 1));
  }

  function shortMonth(month) {
    const [year, monthNumber] = month.split("-");
    return new Intl.DateTimeFormat("en-US", { month: "short" }).format(new Date(Number(year), Number(monthNumber) - 1, 1));
  }

  function formatDate(date) {
    return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(`${date}T12:00:00`));
  }

  function escapeHTML(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("is-visible");
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => {
      elements.toast.classList.remove("is-visible");
    }, 2200);
  }
})();

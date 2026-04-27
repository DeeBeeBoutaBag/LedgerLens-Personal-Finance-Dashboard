# LedgerLens Personal Finance Dashboard

A browser-based finance dashboard for importing transactions, categorizing spending, tracking budgets, and understanding monthly cashflow.

This project is designed as a portfolio app: it demonstrates CSV parsing, data normalization, category inference, budget calculations, visual analytics, local persistence, and automated tests without requiring paid services or setup.

## Features

- Monthly income, spending, net cashflow, and projection cards
- CSV import and export
- Transaction categorization with rule-based inference
- Category spending breakdown
- Editable monthly budgets with over-budget indicators
- Multi-month cashflow trend chart
- Recurring transaction detection
- Search, month, and category filters
- Local persistence with `localStorage`
- Pure finance logic covered by Node's built-in test runner

## Tech

- HTML, CSS, and JavaScript
- No runtime dependencies
- Node test runner for logic tests
- Deployable as a static site on GitHub Pages

## Run Locally

Open `index.html` in a browser, or run:

```bash
npm run serve
```

Then visit:

```text
http://localhost:5175
```

## Test

```bash
npm test
```

## CSV Format

The importer accepts CSV files with these columns:

```text
date,description,amount,category,account,notes
```

Only `date`, `description`, and `amount` are required. If `category` is blank, the app infers one from the description.

## Project Structure

```text
.
├── index.html
├── styles.css
├── src
│   ├── app.js
│   └── financeCore.js
├── test
│   └── financeCore.test.js
└── package.json
```

## Portfolio Notes

Strong next improvements:

- Add Plaid-style account connection mocks
- Add Supabase auth and synced transaction storage
- Add spending anomaly detection
- Add recurring subscription cancellation tracking
- Add Playwright tests for CSV import and budget editing

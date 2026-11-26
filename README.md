# Homeward Mortgage Calculator

A browser-based mortgage planner for exploring fixed-rate home loans. Enter purchase assumptions to see an estimated monthly cost, an amortization schedule, the effect of extra principal payments, and comparisons between saved scenarios.

## Run locally

Requirements: Node.js 20.19+ or 22.12+ and npm.

```sh
npm install
npm run dev
```

Vite prints a local URL after the development server starts.

## Features

- U.S. fixed-rate mortgages in USD with monthly payments and terms from 1 to 50 years.
- Down payment input by amount or percentage.
- Itemized principal and interest, annual property-tax and homeowners-insurance estimates divided by 12, and optional manually entered monthly PMI.
- Monthly and yearly amortization views, including interest, principal, extra principal, balances, and cumulative interest.
- Recurring monthly and one-time principal payments, with baseline and accelerated payoff/interest comparisons.
- Three locally saved scenarios with load, rename, update, duplicate, delete, and side-by-side comparison actions.
- Responsive interface; calculator inputs and saved scenarios remain in the browser.

## Calculation assumptions

- The principal is purchase price minus down payment.
- Fixed-rate principal-and-interest payments use the standard amortization formula. The payment is rounded to cents; schedule interest and each payment are rounded at each monthly step. The contractual final installment is adjusted for the remaining balance.
- Annual tax and insurance inputs are divided by 12 and shown as estimates; they are not derived from location or a tax database.
- PMI is an amount supplied by the user. The app does not estimate when PMI may end.
- Extra payments reduce principal after the regular installment. The payoff schedule stops when the balance reaches zero, and payments are capped to avoid a negative balance.
- The payoff month is calculated from the current date and is an estimate, not a payoff quote.
- Scenarios are stored in versioned browser LocalStorage. They are not synced or backed up. Invalid or incompatible stored scenarios are removed with a visible warning.
- Cash purchases have no loan amortization schedule. Taxes, insurance, and PMI may still be entered as monthly cost estimates.

## Project structure

```text
src/
  features/mortgage/
    calculations.ts             # Pure mortgage and amortization logic
    calculations.test.ts        # Calculation reference and edge-case tests
    MortgageInputForm.tsx       # Labeled loan and expense inputs
    MortgageSummary.tsx         # Monthly costs and payoff metrics
    FinancialCharts.tsx         # Balance, loan-cost, and interest charts
    AmortizationSchedule.tsx    # Monthly and yearly schedule
    ScenarioManager.tsx         # Local scenario lifecycle and comparison
    scenarioStorage.ts          # Versioned LocalStorage validation/recovery
    scenarioStore.ts            # Zustand scenario actions
```

## Quality checks

```sh
npm test
npm run lint
npm run build
```

The test suite includes known-payment references (including a $300,000, 6%, 30-year loan), zero-interest and cash-purchase cases, final-payment rounding, extra-payment payoff, annual summaries, scenario limits/recovery, and key form/scenario interactions.

## Build and static hosting

Run `npm run build`; the production site is written to `dist/`. Deploy that directory to any static web host. The app has no backend or server-side requirements. For a subpath deployment, configure Vite's `base` option to match the hosting path before building.

## Disclaimer

Homeward provides illustrative estimates only. It is not financial, legal, tax, or lending advice and does not provide loan offers, approval, or guaranteed terms. Actual payments and loan terms depend on your lender and circumstances. Verify all amounts with qualified professionals and your lender.

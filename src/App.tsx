import { lazy, Suspense, useMemo, useState } from 'react'
import { House, LockKeyhole, ShieldCheck } from 'lucide-react'
import MortgageInputForm from './features/mortgage/MortgageInputForm'
import MortgageSummary from './features/mortgage/MortgageSummary'
import AmortizationSchedule from './features/mortgage/AmortizationSchedule'
import ScenarioManager from './features/mortgage/ScenarioManager'
import {
  calculateExtraPaymentAnalysis,
  calculateMortgage,
  type MortgageInputs,
} from './features/mortgage/calculations'
import './App.css'

const FinancialCharts = lazy(
  () => import('./features/mortgage/FinancialCharts'),
)

const initialInputs: MortgageInputs = {
  homePrice: 420_000,
  downPayment: 84_000,
  annualInterestRate: 6.5,
  termYears: 30,
  annualPropertyTax: 4_200,
  annualInsurance: 1_800,
  monthlyPmi: 0,
  recurringExtra: 0,
  oneTimeExtra: 0,
  oneTimeMonth: null,
}

function App() {
  const [inputs, setInputs] = useState(initialInputs)
  const result = useMemo(() => {
    try {
      return {
        calculation: calculateMortgage(inputs),
        analysis: calculateExtraPaymentAnalysis(inputs),
        error: null,
      }
    } catch (error) {
      return {
        calculation: null,
        analysis: null,
        error:
          error instanceof Error
            ? error.message
            : 'Check your entries and try again.',
      }
    }
  }, [inputs])

  const updateInput = <K extends keyof MortgageInputs>(
    field: K,
    value: MortgageInputs[K],
  ) => {
    setInputs((previous) => ({ ...previous, [field]: value }))
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a
          className="brand"
          href="#"
          aria-label="Homeward mortgage calculator home"
        >
          <span className="brand-mark">
            <House size={18} strokeWidth={2.2} />
          </span>
          <span>
            homeward<span className="brand-period">.</span>
          </span>
        </a>
        <div className="privacy-badge">
          <LockKeyhole size={13} /> Private by design
        </div>
      </header>

      <main>
        <section className="welcome">
          <div className="welcome-copy">
            <p className="welcome-kicker">
              <span /> YOUR HOME, YOUR NUMBERS
            </p>
            <h1>
              A clearer view of <em>home ownership.</em>
            </h1>
            <p className="welcome-description">
              Explore the real monthly costs of a mortgage, see your path to
              payoff, and compare the choices that shape it.
            </p>
          </div>
          <div className="privacy-note">
            <ShieldCheck size={17} />
            <span>
              Your estimates stay in this browser.
              <br />
              Nothing is sent to a lender.
            </span>
          </div>
        </section>

        <div className="dashboard-layout">
          <MortgageInputForm inputs={inputs} onChange={updateInput} />
          <section
            className="results-column"
            aria-label="Mortgage estimate results"
            aria-live="polite"
          >
            {result.error || !result.calculation || !result.analysis ? (
              <div className="panel error-panel" role="alert">
                <p className="eyebrow">CHECK YOUR INPUTS</p>
                <h2>We cannot calculate this estimate yet.</h2>
                <p>{result.error ?? 'Please review your loan details.'}</p>
              </div>
            ) : (
              <>
                <MortgageSummary
                  inputs={inputs}
                  calculation={result.calculation}
                  analysis={result.analysis}
                />
                <Suspense
                  fallback={
                    <div className="panel chart-loading" role="status">
                      Preparing your charts...
                    </div>
                  }
                >
                  <FinancialCharts
                    calculation={result.calculation}
                    analysis={result.analysis}
                  />
                </Suspense>
                <AmortizationSchedule calculation={result.calculation} />
              </>
            )}
          </section>
        </div>

        <ScenarioManager inputs={inputs} onLoad={setInputs} />
      </main>

      <footer className="app-footer">
        <div className="footer-brand">
          <span className="brand-mark">
            <House size={14} />
          </span>{' '}
          homeward<span className="brand-period">.</span>
        </div>
        <p>
          Illustrative estimates only. Not financial, legal, tax, or lending
          advice, and not a loan offer or guarantee. Actual payments and loan
          terms depend on your lender and circumstances. Taxes and insurance are
          estimates; PMI is entered by you.
        </p>
        <span className="footer-copyright">MADE FOR YOUR NEXT CHAPTER</span>
      </footer>
    </div>
  )
}

export default App

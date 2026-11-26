import { ArrowDownRight, ArrowUpRight, CircleDollarSign } from 'lucide-react'
import type {
  ExtraPaymentAnalysis,
  LoanCalculation,
  MortgageInputs,
} from './calculations'
import {
  formatCurrency,
  formatDurationInMonths,
  formatPayoffDate,
} from './currencyFormatting'

type Props = {
  inputs: MortgageInputs
  calculation: LoanCalculation
  analysis: ExtraPaymentAnalysis
}

function MortgageSummary({ inputs, calculation, analysis }: Props) {
  const costRows = [
    {
      label: 'Principal & interest',
      amount: calculation.monthlyPrincipalAndInterest,
    },
    { label: 'Property tax estimate', amount: calculation.monthlyPropertyTax },
    { label: 'Homeowners insurance', amount: calculation.monthlyInsurance },
    { label: 'Monthly PMI', amount: calculation.monthlyPmi },
  ]
  const hasExtras = inputs.recurringExtra > 0 || inputs.oneTimeExtra > 0

  return (
    <div className="summary-stack">
      <section className="payment-hero panel">
        <div className="payment-hero-copy">
          <div className="payment-icon">
            <CircleDollarSign size={19} />
          </div>
          <div>
            <p className="eyebrow">ESTIMATED MONTHLY COST</p>
            <p className="payment-caption">
              Principal, interest & housing estimates
            </p>
          </div>
        </div>
        <strong className="monthly-total">
          {formatCurrency(calculation.estimatedMonthlyCost)}
        </strong>
        <div className="cost-breakdown">
          {costRows.map((row) => (
            <div className="cost-row" key={row.label}>
              <span>{row.label}</span>
              <strong>{formatCurrency(row.amount)}</strong>
            </div>
          ))}
        </div>
        <div className="cost-total-row">
          <span>Estimated monthly total</span>
          <strong>{formatCurrency(calculation.estimatedMonthlyCost)}</strong>
        </div>
        {inputs.recurringExtra > 0 && (
          <div className="extra-cost-row">
            <span>Including recurring extra principal</span>
            <strong>
              {formatCurrency(calculation.estimatedCostWithRecurringExtra)}
            </strong>
          </div>
        )}
      </section>

      <section className="metric-grid" aria-label="Loan summary">
        <article className="metric-card panel">
          <span className="metric-label">Loan amount</span>
          <strong>{formatCurrency(calculation.loanPrincipal)}</strong>
          <span className="metric-note">
            {inputs.homePrice > 0
              ? `${calculation.downPaymentPercent.toFixed(1)}% down`
              : 'Based on purchase price'}
          </span>
        </article>
        <article className="metric-card panel">
          <span className="metric-label">Total interest</span>
          <strong>{formatCurrency(calculation.totalInterest)}</strong>
          <span className="metric-note">
            Over {formatDurationInMonths(calculation.payoffMonths)}
          </span>
        </article>
        <article className="metric-card panel">
          <span className="metric-label">Estimated payoff</span>
          <strong>{formatDurationInMonths(calculation.payoffMonths)}</strong>
          <span className="metric-note">
            Around {formatPayoffDate(calculation.payoffMonths)}
          </span>
        </article>
      </section>

      {hasExtras && calculation.loanPrincipal > 0 && (
        <section className="panel impact-panel">
          <div className="impact-heading">
            <div>
              <p className="eyebrow">ACCELERATED PAYOFF</p>
              <h3>What extra payments change</h3>
            </div>
            <span className="impact-icon">
              <ArrowDownRight size={17} />
            </span>
          </div>
          <div className="impact-grid">
            <div className="impact-item">
              <span>With your extra payments</span>
              <strong>
                {formatDurationInMonths(
                  analysis.combined.calculation.payoffMonths,
                )}
              </strong>
              <small>
                {formatCurrency(analysis.combined.calculation.totalInterest)}{' '}
                total interest
              </small>
            </div>
            <div className="impact-item impact-saved">
              <span>Potential interest saved</span>
              <strong>{formatCurrency(analysis.combined.interestSaved)}</strong>
              <small>
                {analysis.combined.monthsSaved} months sooner than baseline
              </small>
            </div>
          </div>
          {analysis.combined.monthsSaved === 0 &&
            analysis.combined.interestSaved === 0 && (
              <p className="impact-note">
                <ArrowUpRight size={13} /> The configured extra payment does not
                change this loan's payoff schedule.
              </p>
            )}
        </section>
      )}
    </div>
  )
}

export default MortgageSummary

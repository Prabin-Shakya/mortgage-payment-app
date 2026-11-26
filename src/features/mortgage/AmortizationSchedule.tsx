import { useState } from 'react'
import { CalendarRange, TableProperties } from 'lucide-react'
import {
  summarizeAmortizationByYear,
  type LoanCalculation,
} from './calculations'
import { formatCurrency } from './currencyFormatting'

type Props = {
  calculation: LoanCalculation
}

function AmortizationSchedule({ calculation }: Props) {
  const [view, setView] = useState<'monthly' | 'yearly'>('monthly')
  const rows =
    view === 'monthly'
      ? calculation.schedule.map((row) => ({
          ...row,
          label: `#${row.paymentNumber}`,
        }))
      : summarizeAmortizationByYear(calculation.schedule).map((row) => ({
          ...row,
          label: `Year ${row.year}`,
        }))

  return (
    <section className="panel schedule-panel" aria-labelledby="schedule-title">
      <div className="schedule-heading">
        <div>
          <p className="eyebrow">PAYMENT-BY-PAYMENT DETAIL</p>
          <h2 id="schedule-title">Amortization schedule</h2>
        </div>
        <div
          className="segmented-control schedule-switch"
          role="group"
          aria-label="Schedule view"
        >
          <button
            type="button"
            className={view === 'monthly' ? 'selected' : ''}
            aria-pressed={view === 'monthly'}
            onClick={() => setView('monthly')}
          >
            <TableProperties size={13} /> Monthly
          </button>
          <button
            type="button"
            className={view === 'yearly' ? 'selected' : ''}
            aria-pressed={view === 'yearly'}
            onClick={() => setView('yearly')}
          >
            <CalendarRange size={13} /> Yearly
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="schedule-empty">
          <strong>No amortization schedule for a cash purchase.</strong>
          <span>There is no loan balance to repay.</span>
        </div>
      ) : (
        <div
          className="table-scroll"
          tabIndex={0}
          aria-label={`${view} amortization schedule`}
        >
          <table>
            <thead>
              <tr>
                <th scope="col">{view === 'monthly' ? 'Payment' : 'Year'}</th>
                <th scope="col">Starting balance</th>
                <th scope="col">Total paid</th>
                <th scope="col">Interest</th>
                <th scope="col">Principal</th>
                <th scope="col">Extra principal</th>
                <th scope="col">Ending balance</th>
                <th scope="col">Interest to date</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                return (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    <td>{formatCurrency(row.beginningBalance)}</td>
                    <td>{formatCurrency(row.payment)}</td>
                    <td>{formatCurrency(row.interest)}</td>
                    <td>{formatCurrency(row.principal)}</td>
                    <td>{formatCurrency(row.extraPrincipal)}</td>
                    <td
                      className={row.endingBalance === 0 ? 'paid-off-cell' : ''}
                    >
                      {formatCurrency(row.endingBalance)}
                    </td>
                    <td>{formatCurrency(row.cumulativeInterest)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="schedule-note">
        Monthly payments are rounded to the nearest cent. Your actual lender
        schedule may differ.
      </p>
    </section>
  )
}

export default AmortizationSchedule

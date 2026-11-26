import { ChevronDown, CircleHelp, Info, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import type { MortgageInputs } from './calculations'

type Props = {
  inputs: MortgageInputs
  onChange: <K extends keyof MortgageInputs>(
    field: K,
    value: MortgageInputs[K],
  ) => void
}

function MoneyField({
  id,
  label,
  hint,
  value,
  onChange,
  min = 0,
  max,
  step = 100,
}: {
  id: string
  label: string
  hint?: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
}) {
  return (
    <div className="form-field">
      <label className="field-label" htmlFor={id}>
        {label}
        {hint && <Info size={12} aria-hidden="true" />}
      </label>
      {hint && (
        <span className="field-hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
      <span className="input-shell">
        <span className="input-prefix">$</span>
        <input
          id={id}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) =>
            onChange(event.target.value === '' ? 0 : Number(event.target.value))
          }
          inputMode="decimal"
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
      </span>
    </div>
  )
}

function MortgageInputForm({ inputs, onChange }: Props) {
  const [downPaymentMode, setDownPaymentMode] = useState<'amount' | 'percent'>(
    'amount',
  )
  const [customSelected, setCustomSelected] = useState(false)
  const commonTerms = [10, 15, 20, 25, 30]
  const customTerm = customSelected || !commonTerms.includes(inputs.termYears)
  const downPaymentValue =
    downPaymentMode === 'amount'
      ? inputs.downPayment
      : inputs.homePrice > 0
        ? Number(((inputs.downPayment / inputs.homePrice) * 100).toFixed(2))
        : 0
  const maximumPaymentMonth = Math.max(1, Math.round(inputs.termYears * 12))

  const changeHomePrice = (homePrice: number) => {
    if (downPaymentMode === 'percent' && inputs.homePrice > 0) {
      const downPaymentPercent = (inputs.downPayment / inputs.homePrice) * 100
      onChange('homePrice', homePrice)
      onChange('downPayment', Math.round(homePrice * downPaymentPercent) / 100)
    } else {
      onChange('homePrice', homePrice)
    }
  }

  const changeDownPayment = (value: number) => {
    onChange(
      'downPayment',
      downPaymentMode === 'amount'
        ? value
        : Math.round(((inputs.homePrice * value) / 100) * 100) / 100,
    )
  }

  return (
    <section
      className="panel calculator-panel"
      aria-labelledby="loan-details-title"
    >
      <div className="panel-heading">
        <div className="panel-heading-icon">
          <SlidersHorizontal size={17} />
        </div>
        <div>
          <p className="eyebrow">YOUR LOAN DETAILS</p>
          <h2 id="loan-details-title">Shape your estimate</h2>
        </div>
        <button
          className="icon-quiet"
          type="button"
          aria-label="About mortgage inputs"
          title="Enter your best available estimates. Nothing is sent to a lender."
        >
          <CircleHelp size={16} />
        </button>
      </div>

      <div className="form-section">
        <div className="form-section-heading">
          <span className="step-number">01</span>
          <h3>Purchase & loan</h3>
        </div>
        <MoneyField
          id="home-price"
          label="Home purchase price"
          value={inputs.homePrice}
          onChange={changeHomePrice}
          min={0}
          step={5_000}
        />
        <div className="form-field">
          <div className="field-label-row">
            <label className="field-label" htmlFor="down-payment">
              Down payment
            </label>
            <div
              className="segmented-control"
              role="group"
              aria-label="Down payment unit"
            >
              <button
                type="button"
                aria-pressed={downPaymentMode === 'amount'}
                className={downPaymentMode === 'amount' ? 'selected' : ''}
                onClick={() => setDownPaymentMode('amount')}
              >
                Amount
              </button>
              <button
                type="button"
                aria-pressed={downPaymentMode === 'percent'}
                className={downPaymentMode === 'percent' ? 'selected' : ''}
                onClick={() => setDownPaymentMode('percent')}
              >
                Percent
              </button>
            </div>
          </div>
          <span className="input-shell">
            <span className="input-prefix">
              {downPaymentMode === 'amount' ? '$' : ''}
            </span>
            <input
              id="down-payment"
              type="number"
              min={0}
              max={downPaymentMode === 'amount' ? inputs.homePrice : 100}
              step={downPaymentMode === 'amount' ? 100 : 0.25}
              value={downPaymentValue}
              onChange={(event) =>
                changeDownPayment(
                  event.target.value === '' ? 0 : Number(event.target.value),
                )
              }
              inputMode="decimal"
            />
            {downPaymentMode === 'percent' && (
              <span className="input-suffix">%</span>
            )}
          </span>
          <span className="field-hint">
            Loan amount: $
            {Math.max(0, inputs.homePrice - inputs.downPayment).toLocaleString(
              'en-US',
              { minimumFractionDigits: 2, maximumFractionDigits: 2 },
            )}
          </span>
        </div>
        <div className="form-grid">
          <label className="form-field" htmlFor="interest-rate">
            <span className="field-label">Annual interest rate</span>
            <span className="input-shell">
              <input
                id="interest-rate"
                type="number"
                min={0}
                max={50}
                step={0.01}
                value={inputs.annualInterestRate}
                onChange={(event) =>
                  onChange(
                    'annualInterestRate',
                    event.target.value === '' ? 0 : Number(event.target.value),
                  )
                }
                inputMode="decimal"
              />
              <span className="input-suffix">%</span>
            </span>
          </label>
          <label className="form-field" htmlFor="loan-term">
            <span className="field-label">Loan term</span>
            <span className="select-shell">
              <select
                id="loan-term"
                value={customTerm ? 'custom' : inputs.termYears}
                onChange={(event) => {
                  if (event.target.value === 'custom') {
                    setCustomSelected(true)
                  } else {
                    setCustomSelected(false)
                    onChange('termYears', Number(event.target.value))
                  }
                }}
              >
                {commonTerms.map((term) => (
                  <option value={term} key={term}>
                    {term} years
                  </option>
                ))}
                <option value="custom">Custom</option>
              </select>
              <ChevronDown size={14} />
            </span>
          </label>
        </div>
        {customTerm && (
          <label className="form-field custom-term-field" htmlFor="custom-term">
            <span className="field-label">Custom term</span>
            <span className="input-shell">
              <input
                id="custom-term"
                type="number"
                min={1}
                max={50}
                step={0.5}
                value={inputs.termYears}
                onChange={(event) =>
                  onChange(
                    'termYears',
                    event.target.value === '' ? 0 : Number(event.target.value),
                  )
                }
              />
              <span className="input-suffix">years</span>
            </span>
          </label>
        )}
      </div>

      <div className="form-section">
        <div className="form-section-heading">
          <span className="step-number">02</span>
          <h3>Monthly cost estimates</h3>
        </div>
        <div className="form-grid">
          <MoneyField
            id="annual-tax"
            label="Annual property tax"
            hint="Your annual estimate, divided by 12."
            value={inputs.annualPropertyTax}
            onChange={(value) => onChange('annualPropertyTax', value)}
            step={100}
          />
          <MoneyField
            id="annual-insurance"
            label="Annual homeowners insurance"
            hint="Your annual estimate, divided by 12."
            value={inputs.annualInsurance}
            onChange={(value) => onChange('annualInsurance', value)}
            step={100}
          />
        </div>
        <MoneyField
          id="monthly-pmi"
          label="Monthly PMI"
          hint="Optional amount from your own quote; not estimated by this app."
          value={inputs.monthlyPmi}
          onChange={(value) => onChange('monthlyPmi', value)}
          step={10}
        />
      </div>

      <div className="form-section extra-section">
        <div className="form-section-heading">
          <span className="step-number">03</span>
          <h3>Extra principal</h3>
          <span className="optional-tag">OPTIONAL</span>
        </div>
        <MoneyField
          id="recurring-extra"
          label="Add each month"
          value={inputs.recurringExtra}
          onChange={(value) => onChange('recurringExtra', value)}
          step={50}
        />
        <div className="form-grid">
          <MoneyField
            id="one-time-extra"
            label="One-time extra"
            value={inputs.oneTimeExtra}
            onChange={(value) => onChange('oneTimeExtra', value)}
            step={500}
          />
          <label className="form-field" htmlFor="one-time-month">
            <span className="field-label">Payment number</span>
            <span className="input-shell">
              <input
                id="one-time-month"
                type="number"
                min={1}
                max={maximumPaymentMonth}
                step={1}
                value={inputs.oneTimeMonth ?? 1}
                onChange={(event) =>
                  onChange(
                    'oneTimeMonth',
                    event.target.value === ''
                      ? null
                      : Number(event.target.value),
                  )
                }
                disabled={inputs.oneTimeExtra <= 0}
              />
              <span className="input-suffix">of {maximumPaymentMonth}</span>
            </span>
          </label>
        </div>
        <p className="field-footnote">
          <Info size={13} /> Extra payments are applied directly to principal.
        </p>
      </div>
    </section>
  )
}

export default MortgageInputForm

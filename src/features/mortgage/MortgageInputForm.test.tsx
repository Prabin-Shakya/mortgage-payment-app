import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import MortgageInputForm from './MortgageInputForm'
import type { MortgageInputs } from './calculations'

const inputs: MortgageInputs = {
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

describe('MortgageInputForm', () => {
  it('converts an edited down-payment percentage into its amount', () => {
    const onChange = vi.fn()
    render(<MortgageInputForm inputs={inputs} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'Percent' }))
    const downPayment = screen.getByLabelText('Down payment')
    fireEvent.change(downPayment, { target: { value: '25' } })

    expect(onChange).toHaveBeenCalledWith('downPayment', 105_000)
  })

  it('keeps the annual tax and insurance estimates clearly labeled', () => {
    render(<MortgageInputForm inputs={inputs} onChange={vi.fn()} />)

    expect(screen.getByLabelText('Annual property tax')).toBeInTheDocument()
    expect(
      screen.getByLabelText('Annual homeowners insurance'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Annual property tax')).toHaveAttribute(
      'aria-describedby',
      'annual-tax-hint',
    )
    expect(
      screen.getByLabelText('Annual homeowners insurance'),
    ).toHaveAttribute('aria-describedby', 'annual-insurance-hint')
  })
})

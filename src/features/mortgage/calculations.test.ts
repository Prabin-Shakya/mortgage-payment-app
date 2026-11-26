import { describe, expect, it } from 'vitest'
import {
  calculateExtraPaymentAnalysis,
  calculateMortgage,
  calculateMonthlyPrincipalAndInterest,
  summarizeAmortizationByYear,
  type MortgageInputs,
} from './calculations'

const makeInputs = (
  overrides: Partial<MortgageInputs> = {},
): MortgageInputs => ({
  homePrice: 360_000,
  downPayment: 60_000,
  annualInterestRate: 6,
  termYears: 30,
  annualPropertyTax: 3_600,
  annualInsurance: 1_800,
  monthlyPmi: 80,
  recurringExtra: 0,
  oneTimeExtra: 0,
  oneTimeMonth: null,
  ...overrides,
})

describe('calculateMonthlyPrincipalAndInterest', () => {
  it('matches a known 30-year fixed-rate payment', () => {
    expect(calculateMonthlyPrincipalAndInterest(300_000, 6, 360)).toBe(1_798.65)
  })

  it('handles a known 15-year fixed-rate payment', () => {
    expect(calculateMonthlyPrincipalAndInterest(200_000, 5.5, 180)).toBe(
      1_634.17,
    )
  })

  it('handles zero interest and rejects invalid terms', () => {
    expect(calculateMonthlyPrincipalAndInterest(100_000, 0, 120)).toBe(833.33)
    expect(() => calculateMonthlyPrincipalAndInterest(100_000, 5, 0)).toThrow(
      /whole month/,
    )
  })
})

describe('calculateMortgage', () => {
  it('breaks down monthly expenses and returns a complete schedule', () => {
    const result = calculateMortgage(makeInputs())

    expect(result.loanPrincipal).toBe(300_000)
    expect(result.downPaymentPercent).toBeCloseTo(16.67, 2)
    expect(result.monthlyPrincipalAndInterest).toBe(1_798.65)
    expect(result.monthlyPropertyTax).toBe(300)
    expect(result.monthlyInsurance).toBe(150)
    expect(result.monthlyPmi).toBe(80)
    expect(result.estimatedMonthlyCost).toBe(2_328.65)
    expect(result.schedule).toHaveLength(360)
    expect(result.schedule[0]).toMatchObject({
      paymentNumber: 1,
      beginningBalance: 300_000,
      interest: 1_500,
      principal: 298.65,
      endingBalance: 299_701.35,
    })
    expect(result.schedule.at(-1)?.endingBalance).toBe(0)
    expect(result.totalLoanPaid).toBeCloseTo(300_000 + result.totalInterest, 2)
  })

  it('pays off zero-interest loans without negative balances', () => {
    const result = calculateMortgage(
      makeInputs({
        homePrice: 100_000,
        downPayment: 0,
        annualInterestRate: 0,
        termYears: 10,
        annualPropertyTax: 0,
        annualInsurance: 0,
        monthlyPmi: 0,
      }),
    )

    expect(result.monthlyPrincipalAndInterest).toBe(833.33)
    expect(result.totalInterest).toBe(0)
    expect(result.payoffMonths).toBe(120)
    expect(result.schedule.at(-1)?.payment).toBe(833.73)
    expect(result.schedule.every((row) => row.endingBalance >= 0)).toBe(true)
  })

  it('supports a full cash purchase without creating a loan schedule', () => {
    const result = calculateMortgage(
      makeInputs({
        downPayment: 360_000,
        monthlyPmi: 0,
      }),
    )

    expect(result.loanPrincipal).toBe(0)
    expect(result.monthlyPrincipalAndInterest).toBe(0)
    expect(result.payoffMonths).toBe(0)
    expect(result.schedule).toEqual([])
  })

  it('groups actual monthly payments into complete and partial loan years', () => {
    const result = calculateMortgage(makeInputs({ termYears: 1.5 }))
    const years = summarizeAmortizationByYear(result.schedule)

    expect(years).toHaveLength(2)
    expect(years[0].year).toBe(1)
    expect(years[1].year).toBe(2)
    expect(years[0].payment).toBeCloseTo(
      result.schedule.slice(0, 12).reduce((sum, row) => sum + row.payment, 0),
      2,
    )
    expect(years[1].payment).toBeCloseTo(
      result.schedule.slice(12).reduce((sum, row) => sum + row.payment, 0),
      2,
    )
    expect(years[1].endingBalance).toBe(0)
  })

  it('caps excess extra payments at the remaining principal', () => {
    const result = calculateMortgage(
      makeInputs({
        homePrice: 1_000,
        downPayment: 0,
        annualInterestRate: 0,
        termYears: 30,
        annualPropertyTax: 0,
        annualInsurance: 0,
        monthlyPmi: 0,
        recurringExtra: 5_000,
      }),
    )

    expect(result.schedule).toHaveLength(1)
    expect(result.schedule[0].endingBalance).toBe(0)
    expect(result.schedule[0].extraPrincipal).toBe(997.22)
  })

  it('rejects invalid price, down payment, and one-time payment month', () => {
    expect(() => calculateMortgage(makeInputs({ homePrice: 0 }))).toThrow(
      /greater than zero/,
    )
    expect(() =>
      calculateMortgage(makeInputs({ downPayment: 400_000 })),
    ).toThrow(/cannot exceed/)
    expect(() =>
      calculateMortgage(makeInputs({ annualInterestRate: 50.01 })),
    ).toThrow(/cannot exceed 50%/)
    expect(() =>
      calculateMortgage(
        makeInputs({
          oneTimeExtra: 1_000,
          oneTimeMonth: 361,
        }),
      ),
    ).toThrow(/within the original loan term/)
  })
})

describe('calculateExtraPaymentAnalysis', () => {
  it('compares recurring, one-time, and combined principal payments independently', () => {
    const result = calculateExtraPaymentAnalysis(
      makeInputs({
        recurringExtra: 250,
        oneTimeExtra: 5_000,
        oneTimeMonth: 12,
      }),
    )

    expect(result.baseline.totalInterest).toBeGreaterThan(
      result.recurring.calculation.totalInterest,
    )
    expect(result.baseline.totalInterest).toBeGreaterThan(
      result.oneTime.calculation.totalInterest,
    )
    expect(result.recurring.interestSaved).toBeGreaterThan(0)
    expect(result.oneTime.interestSaved).toBeGreaterThan(0)
    expect(result.combined.interestSaved).toBeGreaterThanOrEqual(
      result.recurring.interestSaved,
    )
    expect(result.combined.interestSaved).toBeGreaterThanOrEqual(
      result.oneTime.interestSaved,
    )
  })
})

export type MortgageInputs = {
  homePrice: number
  downPayment: number
  annualInterestRate: number
  termYears: number
  annualPropertyTax: number
  annualInsurance: number
  monthlyPmi: number
  recurringExtra: number
  oneTimeExtra: number
  oneTimeMonth: number | null
}

export type AmortizationRow = {
  paymentNumber: number
  beginningBalance: number
  payment: number
  interest: number
  principal: number
  extraPrincipal: number
  endingBalance: number
  cumulativeInterest: number
}

export type YearlyAmortizationRow = {
  year: number
  beginningBalance: number
  payment: number
  interest: number
  principal: number
  extraPrincipal: number
  endingBalance: number
  cumulativeInterest: number
}

export type LoanCalculation = {
  loanPrincipal: number
  downPaymentPercent: number
  monthlyPrincipalAndInterest: number
  monthlyPropertyTax: number
  monthlyInsurance: number
  monthlyPmi: number
  estimatedMonthlyCost: number
  estimatedCostWithRecurringExtra: number
  totalInterest: number
  totalLoanPaid: number
  totalPaymentAmount: number
  payoffMonths: number
  oneTimePaymentApplied: boolean
  schedule: AmortizationRow[]
}

export type ExtraPaymentOption = {
  calculation: LoanCalculation
  interestSaved: number
  monthsSaved: number
}

export type ExtraPaymentAnalysis = {
  baseline: LoanCalculation
  recurring: ExtraPaymentOption
  oneTime: ExtraPaymentOption
  combined: ExtraPaymentOption
}

const roundMoney = (amount: number) =>
  Math.round((amount + Number.EPSILON) * 100) / 100

function assertFiniteNonNegative(name: string, value: number) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(
      `${name} must be a finite number greater than or equal to zero.`,
    )
  }
}

export function calculateMonthlyPrincipalAndInterest(
  principal: number,
  annualInterestRatePercent: number,
  termMonths: number,
): number {
  assertFiniteNonNegative('Loan principal', principal)
  assertFiniteNonNegative('Annual interest rate', annualInterestRatePercent)
  if (!Number.isInteger(termMonths) || termMonths < 1) {
    throw new RangeError('Loan term must be at least one whole month.')
  }
  if (principal === 0) return 0

  const monthlyRate = annualInterestRatePercent / 100 / 12
  if (monthlyRate === 0) return roundMoney(principal / termMonths)

  const discountFactor = -Math.expm1(-termMonths * Math.log1p(monthlyRate))
  return roundMoney((principal * monthlyRate) / discountFactor)
}

function validateInputs(inputs: MortgageInputs) {
  assertFiniteNonNegative('Home price', inputs.homePrice)
  if (inputs.homePrice === 0)
    throw new RangeError('Home price must be greater than zero.')
  assertFiniteNonNegative('Down payment', inputs.downPayment)
  if (inputs.downPayment > inputs.homePrice) {
    throw new RangeError('Down payment cannot exceed the home price.')
  }
  assertFiniteNonNegative('Annual interest rate', inputs.annualInterestRate)
  if (inputs.annualInterestRate > 50) {
    throw new RangeError('Annual interest rate cannot exceed 50%.')
  }
  if (
    !Number.isFinite(inputs.termYears) ||
    inputs.termYears <= 0 ||
    inputs.termYears > 50
  ) {
    throw new RangeError(
      'Loan term must be greater than zero and no more than 50 years.',
    )
  }
  assertFiniteNonNegative('Annual property tax', inputs.annualPropertyTax)
  assertFiniteNonNegative('Annual homeowners insurance', inputs.annualInsurance)
  assertFiniteNonNegative('Monthly PMI', inputs.monthlyPmi)
  assertFiniteNonNegative('Recurring extra payment', inputs.recurringExtra)
  assertFiniteNonNegative('One-time extra payment', inputs.oneTimeExtra)

  if (inputs.oneTimeExtra > 0) {
    const termMonths = Math.round(inputs.termYears * 12)
    if (
      inputs.oneTimeMonth === null ||
      !Number.isInteger(inputs.oneTimeMonth) ||
      inputs.oneTimeMonth < 1 ||
      inputs.oneTimeMonth > termMonths
    ) {
      throw new RangeError(
        'One-time payment month must be within the original loan term.',
      )
    }
  }
}

function buildSchedule(
  principal: number,
  monthlyRate: number,
  termMonths: number,
  scheduledPayment: number,
  recurringExtra: number,
  oneTimeExtra: number,
  oneTimeMonth: number | null,
): {
  schedule: AmortizationRow[]
  totalInterest: number
  totalPaymentAmount: number
  oneTimePaymentApplied: boolean
} {
  const schedule: AmortizationRow[] = []
  let balance = roundMoney(principal)
  let cumulativeInterest = 0
  let totalPaymentAmount = 0
  let oneTimePaymentApplied = false

  for (
    let paymentNumber = 1;
    paymentNumber <= termMonths && balance > 0;
    paymentNumber += 1
  ) {
    const beginningBalance = balance
    const interest = roundMoney(beginningBalance * monthlyRate)
    const amountDue = roundMoney(beginningBalance + interest)
    const paymentTarget =
      paymentNumber === termMonths ? amountDue : scheduledPayment
    const regularPayment = roundMoney(Math.min(paymentTarget, amountDue))
    const principalPaid = roundMoney(
      Math.min(beginningBalance, Math.max(0, regularPayment - interest)),
    )
    const remainingAfterRegular = roundMoney(
      Math.max(0, beginningBalance - principalPaid),
    )
    const scheduledExtra =
      recurringExtra + (paymentNumber === oneTimeMonth ? oneTimeExtra : 0)
    const extraPrincipal = roundMoney(
      Math.min(remainingAfterRegular, scheduledExtra),
    )
    if (
      paymentNumber === oneTimeMonth &&
      extraPrincipal > 0 &&
      oneTimeExtra > 0
    ) {
      oneTimePaymentApplied = true
    }
    balance = roundMoney(Math.max(0, remainingAfterRegular - extraPrincipal))
    cumulativeInterest = roundMoney(cumulativeInterest + interest)
    const payment = roundMoney(interest + principalPaid + extraPrincipal)
    totalPaymentAmount = roundMoney(totalPaymentAmount + payment)

    schedule.push({
      paymentNumber,
      beginningBalance,
      payment,
      interest,
      principal: principalPaid,
      extraPrincipal,
      endingBalance: balance,
      cumulativeInterest,
    })
  }

  return {
    schedule,
    totalInterest: cumulativeInterest,
    totalPaymentAmount,
    oneTimePaymentApplied,
  }
}

export function calculateMortgage(inputs: MortgageInputs): LoanCalculation {
  validateInputs(inputs)

  const termMonths = Math.round(inputs.termYears * 12)
  const loanPrincipal = roundMoney(inputs.homePrice - inputs.downPayment)
  const monthlyRate = inputs.annualInterestRate / 100 / 12
  const monthlyPrincipalAndInterest = calculateMonthlyPrincipalAndInterest(
    loanPrincipal,
    inputs.annualInterestRate,
    termMonths,
  )
  const amortization = buildSchedule(
    loanPrincipal,
    monthlyRate,
    termMonths,
    monthlyPrincipalAndInterest,
    inputs.recurringExtra,
    inputs.oneTimeExtra,
    inputs.oneTimeMonth,
  )
  const monthlyPropertyTax = roundMoney(inputs.annualPropertyTax / 12)
  const monthlyInsurance = roundMoney(inputs.annualInsurance / 12)
  const monthlyPmi = roundMoney(inputs.monthlyPmi)
  const estimatedMonthlyCost = roundMoney(
    monthlyPrincipalAndInterest +
      monthlyPropertyTax +
      monthlyInsurance +
      monthlyPmi,
  )
  const totalLoanPaid = roundMoney(loanPrincipal + amortization.totalInterest)

  return {
    loanPrincipal,
    downPaymentPercent: roundMoney(
      (inputs.downPayment / inputs.homePrice) * 100,
    ),
    monthlyPrincipalAndInterest,
    monthlyPropertyTax,
    monthlyInsurance,
    monthlyPmi,
    estimatedMonthlyCost,
    estimatedCostWithRecurringExtra: roundMoney(
      estimatedMonthlyCost + inputs.recurringExtra,
    ),
    totalInterest: amortization.totalInterest,
    totalLoanPaid,
    totalPaymentAmount: amortization.totalPaymentAmount,
    payoffMonths: amortization.schedule.length,
    oneTimePaymentApplied: amortization.oneTimePaymentApplied,
    schedule: amortization.schedule,
  }
}

export function summarizeAmortizationByYear(
  schedule: AmortizationRow[],
): YearlyAmortizationRow[] {
  const years: YearlyAmortizationRow[] = []
  for (const row of schedule) {
    const year = Math.ceil(row.paymentNumber / 12)
    const current = years[year - 1]
    if (!current) {
      years.push({
        year,
        beginningBalance: row.beginningBalance,
        payment: row.payment,
        interest: row.interest,
        principal: row.principal,
        extraPrincipal: row.extraPrincipal,
        endingBalance: row.endingBalance,
        cumulativeInterest: row.cumulativeInterest,
      })
      continue
    }

    current.payment = roundMoney(current.payment + row.payment)
    current.interest = roundMoney(current.interest + row.interest)
    current.principal = roundMoney(current.principal + row.principal)
    current.extraPrincipal = roundMoney(
      current.extraPrincipal + row.extraPrincipal,
    )
    current.endingBalance = row.endingBalance
    current.cumulativeInterest = row.cumulativeInterest
  }
  return years
}

function compareToBaseline(
  calculation: LoanCalculation,
  baseline: LoanCalculation,
): ExtraPaymentOption {
  return {
    calculation,
    interestSaved: roundMoney(
      Math.max(0, baseline.totalInterest - calculation.totalInterest),
    ),
    monthsSaved: Math.max(0, baseline.payoffMonths - calculation.payoffMonths),
  }
}

export function calculateExtraPaymentAnalysis(
  inputs: MortgageInputs,
): ExtraPaymentAnalysis {
  const baseline = calculateMortgage({
    ...inputs,
    recurringExtra: 0,
    oneTimeExtra: 0,
    oneTimeMonth: null,
  })
  const recurringCalculation = calculateMortgage({
    ...inputs,
    oneTimeExtra: 0,
    oneTimeMonth: null,
  })
  const oneTimeCalculation = calculateMortgage({ ...inputs, recurringExtra: 0 })
  const combinedCalculation = calculateMortgage(inputs)

  return {
    baseline,
    recurring: compareToBaseline(recurringCalculation, baseline),
    oneTime: compareToBaseline(oneTimeCalculation, baseline),
    combined: compareToBaseline(combinedCalculation, baseline),
  }
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const compactCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

export const formatCurrency = (amount: number) =>
  currencyFormatter.format(amount)
export const formatCompactCurrency = (amount: number) =>
  compactCurrencyFormatter.format(amount)

export function formatDurationInMonths(months: number) {
  const years = Math.floor(months / 12)
  const remainingMonths = months % 12
  if (years === 0)
    return `${remainingMonths} ${remainingMonths === 1 ? 'month' : 'months'}`
  if (remainingMonths === 0) return `${years} ${years === 1 ? 'year' : 'years'}`
  return `${years}y ${remainingMonths}m`
}

export function formatPayoffDate(months: number, from = new Date()) {
  if (months <= 0) return 'No loan balance'
  const date = new Date(from.getFullYear(), from.getMonth() + months, 1)
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(date)
}

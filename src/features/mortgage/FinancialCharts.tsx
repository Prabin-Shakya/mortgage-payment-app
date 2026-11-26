import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  summarizeAmortizationByYear,
  type ExtraPaymentAnalysis,
  type LoanCalculation,
} from './calculations'

type Props = {
  calculation: LoanCalculation
  analysis: ExtraPaymentAnalysis
}

const COLORS = ['#368b72', '#94b9a7']
const tooltipStyle = {
  background: '#fff',
  border: '1px solid #e4e9e5',
  borderRadius: 9,
  color: '#26372e',
  fontSize: 12,
}
const money = (value: number) =>
  value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  })

function FinancialCharts({ calculation, analysis }: Props) {
  const yearly = summarizeAmortizationByYear(calculation.schedule)
  const balanceData = [
    { year: 0, balance: calculation.loanPrincipal },
    ...yearly.map((row) => ({ year: row.year, balance: row.endingBalance })),
  ]
  const breakdown = [
    { name: 'Principal', value: calculation.loanPrincipal },
    { name: 'Interest', value: calculation.totalInterest },
  ].filter((item) => item.value > 0)
  const interestComparison = [
    { name: 'Base loan', interest: analysis.baseline.totalInterest },
    {
      name: 'With extras',
      interest: analysis.combined.calculation.totalInterest,
    },
  ]

  return (
    <div className="visualization-grid">
      <article className="panel chart-panel">
        <div className="chart-heading">
          <div>
            <p className="eyebrow">PAYDOWN PATH</p>
            <h3>Balance over time</h3>
          </div>
          <span className="chart-unit">USD</span>
        </div>
        {calculation.schedule.length === 0 ? (
          <div className="chart-empty">
            A cash purchase has no loan balance to chart.
          </div>
        ) : (
          <div className="chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={balanceData}
                margin={{ top: 10, right: 12, left: -14, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#368b72" stopOpacity={0.22} />
                    <stop
                      offset="100%"
                      stopColor="#368b72"
                      stopOpacity={0.015}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#edf0ed" vertical={false} />
                <XAxis
                  dataKey="year"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#8b958e', fontSize: 10 }}
                  tickFormatter={(value: number) =>
                    value === 0 ? 'Start' : `Yr ${value}`
                  }
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#8b958e', fontSize: 10 }}
                  tickFormatter={(value: number) =>
                    `$${Math.round(value / 1000)}k`
                  }
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [
                    money(Number(value)),
                    'Remaining balance',
                  ]}
                  labelFormatter={(value) =>
                    value === 0 ? 'Loan start' : `Year ${value}`
                  }
                />
                <Area
                  type="monotone"
                  dataKey="balance"
                  stroke="#368b72"
                  strokeWidth={2.2}
                  fill="url(#balanceFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </article>

      <article className="panel chart-panel">
        <div className="chart-heading">
          <div>
            <p className="eyebrow">TOTAL LOAN COST</p>
            <h3>Principal vs. interest</h3>
          </div>
          <span className="chart-unit">USD</span>
        </div>
        {breakdown.length === 0 ? (
          <div className="chart-empty">
            No loan principal or interest is owed.
          </div>
        ) : (
          <>
            <div className="donut-chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={breakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="67%"
                    outerRadius="88%"
                    paddingAngle={3}
                    stroke="none"
                  >
                    {breakdown.map((item, index) => (
                      <Cell key={item.name} fill={COLORS[index]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) => [money(Number(value)), '']}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <strong>{money(calculation.totalLoanPaid)}</strong>
                <span>loan total</span>
              </div>
            </div>
            <div className="chart-legend">
              <span>
                <i className="principal-key" /> Principal{' '}
                <b>{money(calculation.loanPrincipal)}</b>
              </span>
              <span>
                <i className="interest-key" /> Interest{' '}
                <b>{money(calculation.totalInterest)}</b>
              </span>
            </div>
          </>
        )}
      </article>

      <article className="panel chart-panel wide-chart">
        <div className="chart-heading">
          <div>
            <p className="eyebrow">EXTRA PAYMENT IMPACT</p>
            <h3>Interest paid, side by side</h3>
          </div>
          <span className="chart-unit">USD</span>
        </div>
        <div className="chart-area short-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={interestComparison}
              margin={{ top: 10, right: 15, left: -13, bottom: 0 }}
            >
              <CartesianGrid stroke="#edf0ed" vertical={false} />
              <XAxis
                dataKey="name"
                tickLine={false}
                axisLine={false}
                tick={{ fill: '#8b958e', fontSize: 10 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fill: '#8b958e', fontSize: 10 }}
                tickFormatter={(value: number) =>
                  `$${Math.round(value / 1000)}k`
                }
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [money(Number(value)), 'Interest']}
              />
              <Bar
                dataKey="interest"
                fill="#368b72"
                radius={[5, 5, 0, 0]}
                maxBarSize={56}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {analysis.combined.interestSaved > 0 && (
          <p className="chart-takeaway">
            Extra payments save{' '}
            <strong>{money(analysis.combined.interestSaved)}</strong> in
            interest and shorten payoff by{' '}
            <strong>{analysis.combined.monthsSaved} months</strong>.
          </p>
        )}
      </article>
    </div>
  )
}

export default FinancialCharts

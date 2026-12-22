import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ApiError, api } from '../api.ts'
import { FormError } from '../FormError.tsx'
import {
  cashMonthLabel,
  displayDate,
  formatPounds,
  greetingDate,
  integerPercent,
  percentChange,
  taxYearSoFar,
} from '../format.ts'
import { defaultTaxYear, setAsideDeadline } from '../tax-year.ts'

type CashMonth = {
  month: string
  incomePence: number
  expensePence: number
}

type RecentRow = {
  kind: 'treatment' | 'expense'
  occurredOn: string
  title: string
  detail: string
  amountPence: number
}

type Dashboard = {
  today: string
  incomeThisMonthPence: number
  expenseThisMonthPence: number
  incomeLastMonthPence: number
  profitTaxYearPence: number
  estimatedTaxOwedPence: number
  cashflow: CashMonth[]
  receiptsFiled: number
  receiptsTotal: number
  taxYearProgress: number
  recent: RecentRow[]
}

type Account = {
  name: string
}

const BAR_TRACK = 128

function barPixels(pence: number, max: number): number {
  if (max <= 0) return 10
  return Math.round((Math.max(0, pence) / max) * BAR_TRACK)
}

function CashChart({ months }: { months: CashMonth[] }) {
  const max = months.reduce(
    (highest, month) => Math.max(highest, month.incomePence, month.expensePence),
    0,
  )

  return (
    <figure className="cash">
      <figcaption className="cash-head">
        <h2>Income and expenses</h2>
        <ul className="legend">
          <li>
            <span className="swatch income" aria-hidden="true" />
            Income
          </li>
          <li>
            <span className="swatch expense" aria-hidden="true" />
            Expenses
          </li>
        </ul>
      </figcaption>
      {months.length === 0 ? (
        <p className="notice">No months in this tax year yet.</p>
      ) : (
        <div className="cash-scroll">
          <div className="cash-bars">
            {months.map((month) => {
              const label = cashMonthLabel(month.month)
              return (
                <div key={month.month} className="month">
                  <div className="pair" aria-hidden="true">
                    <span
                      className="bar income"
                      style={{ height: `${barPixels(month.incomePence, max)}px` }}
                    />
                    <span
                      className="bar expense"
                      style={{ height: `${barPixels(month.expensePence, max)}px` }}
                    />
                  </div>
                  <p className="month-name">{label.short}</p>
                  <p className={month.incomePence === 0 ? 'month-fig income is-zero' : 'month-fig income'}>
                    <span className="sr-only">{label.full} income </span>
                    {formatPounds(month.incomePence)}
                  </p>
                  <p className={month.expensePence === 0 ? 'month-fig expense is-zero' : 'month-fig expense'}>
                    <span className="sr-only">{label.full} expenses </span>
                    {formatPounds(month.expensePence)}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </figure>
  )
}

export function DashboardPage() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let gone = false
    Promise.all([api<Dashboard>('/dashboard'), api<Account>('/users/me')])
      .then(([figures, user]) => {
        if (gone) return
        setDashboard(figures)
        setName(user.name)
      })
      .catch((err: unknown) => {
        if (gone || (err instanceof ApiError && err.status === 401)) return
        setError(err instanceof ApiError ? err.message : 'Could not load the dashboard')
      })
      .finally(() => {
        if (!gone) setLoading(false)
      })
    return () => {
      gone = true
    }
  }, [])

  if (loading || !dashboard) {
    return (
      <section className="dash">
        {error ? <FormError message={error} /> : <p className="notice">Loading…</p>}
      </section>
    )
  }

  const incomeChange =
    dashboard.incomeLastMonthPence > 0
      ? percentChange(dashboard.incomeThisMonthPence, dashboard.incomeLastMonthPence)
      : null
  const progress = integerPercent(dashboard.taxYearProgress)
  const progressWidth = Math.min(100, Math.max(0, progress))

  return (
    <section className="dash">
      <header className="dash-head">
        <div>
          <p className="dash-date">{greetingDate(dashboard.today)}</p>
          <h1>Hello, {name}</h1>
        </div>
        <Link className="primary" to="/log">
          Add transaction
        </Link>
      </header>

      <div className="metric-grid">
        <article className="metric">
          <h2>This month&apos;s income</h2>
          <p className="amount earned">{formatPounds(dashboard.incomeThisMonthPence)}</p>
          {incomeChange !== null ? (
            <p className={incomeChange > 0 ? 'sub up' : incomeChange < 0 ? 'sub down' : 'sub'}>
              {incomeChange > 0 ? `+${incomeChange}%` : `${incomeChange}%`} from last month
            </p>
          ) : null}
        </article>
        <article className="metric">
          <h2>This month&apos;s expenses</h2>
          <p className="amount spent">{formatPounds(dashboard.expenseThisMonthPence)}</p>
        </article>
        <article className="metric">
          <h2>Tax-year profit</h2>
          <p className={dashboard.profitTaxYearPence < 0 ? 'amount spent' : 'amount earned'}>
            {formatPounds(dashboard.profitTaxYearPence)}
          </p>
          <p className="sub">{taxYearSoFar(dashboard.today)}</p>
        </article>
        <article className="metric">
          <h2>Estimated tax</h2>
          <p className="amount">{formatPounds(dashboard.estimatedTaxOwedPence)}</p>
          <p className="sub">Set aside by {setAsideDeadline(defaultTaxYear())}</p>
        </article>
      </div>

      <CashChart months={dashboard.cashflow} />

      <section className="panel" aria-labelledby="readiness-heading">
        <h2 id="readiness-heading">Tax readiness</h2>
        <div className="ready-grid">
          <div>
            <p className="kicker">Receipts</p>
            <p className="ready-value">
              {dashboard.receiptsFiled} / {dashboard.receiptsTotal}
            </p>
          </div>
          <div>
            <p className="kicker">Year progress</p>
            <p className="ready-value">{progress}%</p>
            <div className="track" aria-hidden="true">
              <span style={{ width: `${progressWidth}%` }} />
            </div>
          </div>
          <Link to={`/tax?taxYear=${defaultTaxYear()}`}>Tax summary</Link>
        </div>
      </section>

      <section className="panel" aria-labelledby="activity-heading">
        <h2 id="activity-heading">Recent activity</h2>
        <div className="table-scroll">
          <table className="activity">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Type</span>
                </th>
                <th scope="col">Date</th>
                <th scope="col">Description</th>
                <th scope="col" className="num">
                  Amount
                </th>
                <th scope="col">
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {dashboard.recent.length === 0 ? (
                <tr>
                  <td className="empty" colSpan={5}>
                    There are no entries yet.
                  </td>
                </tr>
              ) : (
                dashboard.recent.map((row, index) => (
                  <tr key={`${row.kind}-${row.occurredOn}-${row.title}-${index}`}>
                    <td>
                      {row.kind === 'treatment' ? (
                        <span className="sign plus" aria-label="Treatment">
                          +
                        </span>
                      ) : (
                        <span className="sign minus" aria-label="Expense">
                          −
                        </span>
                      )}
                    </td>
                    <td>{displayDate(row.occurredOn)}</td>
                    <td>
                      <span className="activity-title">{row.title}</span>
                      {row.detail ? <span className="activity-detail">{row.detail}</span> : null}
                    </td>
                    <td className="num">{formatPounds(row.amountPence)}</td>
                    <td className="open">
                      <Link
                        to={
                          row.kind === 'treatment'
                            ? `/income?taxYear=${defaultTaxYear()}`
                            : `/expenses?taxYear=${defaultTaxYear()}`
                        }
                      >
                        View all
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ApiError, api } from '../api.ts'
import { FormError } from '../FormError.tsx'
import { displayDate, formatPounds } from '../format.ts'

type Named = {
  id: number
  name: string
}

type IncomeRow = {
  id: number
  occurredOn: string
  client: Named & { automatic: boolean }
  workplace: Named | null
  treatmentType: { id: number; name: string } | null
  hours: number
  minutes: number
  amountPence: number
}

type TableRow = {
  key: string
  occurredOn: string
  clientName: string
  detail: string
  amountPence: number
}

type IncomeList = {
  taxYear: string
  rows: IncomeRow[]
}

type TaxSummary = {
  periodStart: string
  periodEnd: string
  incomePence: number
}

type Dashboard = {
  incomeThisMonthPence: number
}

const TAX_YEAR = 2026

function clientCountDetail(count: number): string {
  return count === 1 ? '1 client' : `${count} clients`
}

function incomeTableRows(rows: IncomeRow[]): TableRow[] {
  const table: TableRow[] = []
  const groups = new Map<string, TableRow & { count: number }>()

  for (const row of rows) {
    if (row.client.automatic && row.workplace) {
      const key = `${row.occurredOn}:${row.workplace.id}`
      const existing = groups.get(key)
      if (existing) {
        existing.amountPence += row.amountPence
        existing.count += 1
        existing.detail = clientCountDetail(existing.count)
        continue
      }
      const summary = {
        key,
        occurredOn: row.occurredOn,
        clientName: row.workplace.name,
        detail: clientCountDetail(1),
        amountPence: row.amountPence,
        count: 1,
      }
      groups.set(key, summary)
      table.push(summary)
      continue
    }
    table.push({
      key: String(row.id),
      occurredOn: row.occurredOn,
      clientName: row.client.name,
      detail: row.treatmentType?.name ?? 'Default rate',
      amountPence: row.amountPence,
    })
  }

  return table
}

function formatDuration(totalMinutes: number): string {
  const safe = Number.isFinite(totalMinutes) ? Math.max(0, Math.trunc(totalMinutes)) : 0
  const hours = Math.trunc(safe / 60)
  const minutes = safe % 60
  return `${hours}h ${minutes}m`
}

export function IncomePage() {
  const [income, setIncome] = useState<IncomeList | null>(null)
  const [summary, setSummary] = useState<TaxSummary | null>(null)
  const [monthPence, setMonthPence] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let gone = false
    Promise.all([
      api<IncomeList>(`/income?taxYear=${TAX_YEAR}`),
      api<TaxSummary>(`/tax/summary?taxYear=${TAX_YEAR}`),
      api<Dashboard>('/dashboard'),
    ])
      .then(([rows, tax, dashboard]) => {
        if (gone) return
        setIncome(rows)
        setSummary(tax)
        setMonthPence(dashboard.incomeThisMonthPence)
      })
      .catch((err: unknown) => {
        if (gone || (err instanceof ApiError && err.status === 401)) return
        setError(err instanceof ApiError ? err.message : 'Could not load income')
      })
      .finally(() => {
        if (!gone) setLoading(false)
      })
    return () => {
      gone = true
    }
  }, [])

  if (loading || !income || !summary || monthPence === null) {
    return (
      <section className="income-page">
        {error ? <FormError message={error} /> : <p className="notice">Loading…</p>}
      </section>
    )
  }

  const totalMinutes = income.rows.reduce(
    (sum, row) => sum + row.hours * 60 + row.minutes,
    0,
  )
  const tableRows = incomeTableRows(income.rows)
  const range = `${displayDate(summary.periodStart)} – ${displayDate(summary.periodEnd)}`

  return (
    <section className="income-page">
      <header className="income-head">
        <div>
          <h1>Income</h1>
          <p className="income-range">{range}</p>
        </div>
        <Link className="primary" to="/log">
          Add transaction
        </Link>
      </header>

      <div className="metric-grid">
        <article className="metric">
          <h2>Year income</h2>
          <p className="amount">{formatPounds(summary.incomePence)}</p>
          <p className="sub">The guarantee top-up is already included in this total.</p>
        </article>
        <article className="metric">
          <h2>This month</h2>
          <p className="amount">{formatPounds(monthPence)}</p>
        </article>
        <article className="metric">
          <h2>Total time</h2>
          <p className="amount time">{formatDuration(totalMinutes)}</p>
        </article>
      </div>

      {income.rows.length === 0 ? (
        <div className="panel income-empty">
          <p>There is no income this year yet.</p>
          <Link className="primary" to="/log">
            Add transaction
          </Link>
        </div>
      ) : (
        <section className="panel" aria-labelledby="income-table-heading">
          <h2 id="income-table-heading" className="sr-only">
            Income for {income.taxYear}
          </h2>
          <div className="table-scroll">
            <table className="activity">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Client</th>
                  <th scope="col">Detail</th>
                  <th scope="col" className="num">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row) => (
                  <tr key={row.key}>
                    <td>{displayDate(row.occurredOn)}</td>
                    <td>{row.clientName}</td>
                    <td>{row.detail}</td>
                    <td className="num positive">{formatPounds(row.amountPence)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </section>
  )
}

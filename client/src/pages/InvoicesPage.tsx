import { useEffect, useState, type FormEvent } from 'react'
import { ApiError, api, apiBlob } from '../api.ts'
import { FormError } from '../FormError.tsx'
import { browserDateToApi, displayDate, formatPounds } from '../format.ts'

type Named = {
  id: number
  name: string
}

type Directory = {
  workplaces: Named[]
  clients: Named[]
}

type RecipientKind = 'workplace' | 'client'
type PeriodKind = 'day' | 'week' | 'month'
type InvoiceStatus = 'sent' | 'paid' | 'overdue'

type InvoiceLine = {
  description: string
  occurredOn: string
  amountPence: number
}

type InvoicePreview = {
  recipientType: RecipientKind
  recipientName: string
  recipientAddressLines: string[]
  periodStart: string
  periodEnd: string
  lines: InvoiceLine[]
  amountPence: number
}

type Invoice = InvoicePreview & {
  id: number
  number: string
  recipientId: number
  issuedOn: string
  dueOn: string
  paidOn: string | null
  status: InvoiceStatus
}

type InvoiceBody = {
  recipientType: RecipientKind
  recipientId: number
  periodKind: PeriodKind
  periodStart: string
}

type RowError = {
  id: number
  message: string
}

const STATUS_LABEL: Record<InvoiceStatus, string> = {
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue',
}

function londonParts(): { day: string; month: string; year: string } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(new Date())
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''
  return { day: read('day'), month: read('month'), year: read('year') }
}

function londonTodayInput(): string {
  const { day, month, year } = londonParts()
  return `${year}-${month}-${day}`
}

function londonTodayApi(): string {
  const { day, month, year } = londonParts()
  return `${day}-${month}-${year}`
}

function londonMonthKey(): string {
  const { month, year } = londonParts()
  return `${year}-${month}`
}

function monthKey(value: string): string | null {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value)
  if (!match) return null
  return `${match[3]}-${match[2]}`
}

function periodLabel(start: string, end: string): string {
  if (start === end) return displayDate(start)
  return `${displayDate(start)} – ${displayDate(end)}`
}

function failureMessage(reason: unknown, fallback: string): string {
  return reason instanceof ApiError ? reason.message : fallback
}

export function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[] | null>(null)
  const [directory, setDirectory] = useState<Directory | null>(null)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const [recipientKind, setRecipientKind] = useState<RecipientKind>('workplace')
  const [recipientId, setRecipientId] = useState('')
  const [periodKind, setPeriodKind] = useState<PeriodKind>('day')
  const [date, setDate] = useState(londonTodayInput)
  const [preview, setPreview] = useState<InvoicePreview | null>(null)
  const [formError, setFormError] = useState('')
  const [pending, setPending] = useState<'preview' | 'issue' | null>(null)
  const [payingId, setPayingId] = useState<number | null>(null)
  const [downloadingId, setDownloadingId] = useState<number | null>(null)
  const [rowError, setRowError] = useState<RowError | null>(null)

  useEffect(() => {
    let gone = false
    Promise.all([api<Invoice[]>('/invoices'), api<Directory>('/directory')])
      .then(([list, people]) => {
        if (gone) return
        setInvoices(list)
        setDirectory(people)
      })
      .catch((err: unknown) => {
        if (gone || (err instanceof ApiError && err.status === 401)) return
        setLoadError(err instanceof ApiError ? err.message : 'Could not load invoices')
      })
      .finally(() => {
        if (!gone) setLoading(false)
      })
    return () => {
      gone = true
    }
  }, [])

  const recipients =
    directory === null
      ? []
      : recipientKind === 'workplace'
        ? directory.workplaces
        : directory.clients

  function clearDraft() {
    setPreview(null)
    setFormError('')
  }

  function readBody(): InvoiceBody | null {
    const periodStart = date === '' ? londonTodayApi() : browserDateToApi(date)
    if (!periodStart) {
      setFormError('Enter a valid date.')
      setPreview(null)
      return null
    }
    if (recipientId === '') {
      setFormError('Choose a recipient.')
      setPreview(null)
      return null
    }
    const id = Number(recipientId)
    if (!Number.isInteger(id) || !recipients.some((person) => person.id === id)) {
      setFormError('Choose a recipient.')
      setPreview(null)
      return null
    }
    return {
      recipientType: recipientKind,
      recipientId: id,
      periodKind,
      periodStart,
    }
  }

  async function reloadList(): Promise<void> {
    const list = await api<Invoice[]>('/invoices')
    setInvoices(list)
  }

  async function onPreview() {
    const body = readBody()
    if (!body || pending !== null) return
    setPending('preview')
    setFormError('')
    try {
      const draft = await api<InvoicePreview>('/invoices/preview', { method: 'POST', body })
      setPreview(draft)
    } catch (err) {
      setPreview(null)
      setFormError(failureMessage(err, 'Could not preview this invoice'))
    } finally {
      setPending(null)
    }
  }

  async function onIssue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = readBody()
    if (!body || pending !== null) return
    setPending('issue')
    setFormError('')
    try {
      const created = await api<Invoice>('/invoices', { method: 'POST', body })
      try {
        await reloadList()
      } catch {
        setInvoices((current) =>
          current ? [created, ...current.filter((row) => row.id !== created.id)] : [created],
        )
      }
    } catch (err) {
      setFormError(failureMessage(err, 'Could not issue this invoice'))
    } finally {
      setPending(null)
    }
  }

  async function markPaid(id: number) {
    if (payingId !== null || downloadingId !== null) return
    setPayingId(id)
    setRowError(null)
    try {
      const paid = await api<Invoice>(`/invoices/${id}/pay`, { method: 'POST' })
      try {
        await reloadList()
      } catch {
        setInvoices((current) =>
          current ? current.map((row) => (row.id === paid.id ? paid : row)) : current,
        )
      }
    } catch (err) {
      setRowError({ id, message: failureMessage(err, 'Could not mark this invoice paid') })
    } finally {
      setPayingId(null)
    }
  }

  async function downloadPdf(invoice: Invoice) {
    if (payingId !== null || downloadingId !== null) return
    setDownloadingId(invoice.id)
    setRowError(null)
    try {
      const bytes = await apiBlob(`/invoices/${invoice.id}/pdf`)
      const file = new Blob([bytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(file)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `${invoice.number}.pdf`
      document.body.append(anchor)
      anchor.click()
      anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (err) {
      setRowError({
        id: invoice.id,
        message: failureMessage(err, 'Could not download this invoice'),
      })
    } finally {
      setDownloadingId(null)
    }
  }

  if (loading || !invoices || !directory) {
    return (
      <section className="invoice-page">
        {loadError ? <FormError message={loadError} /> : <p className="notice">Loading…</p>}
      </section>
    )
  }

  const monthKeyToday = londonMonthKey()
  const outstandingPence = invoices.reduce(
    (sum, row) => (row.status === 'sent' || row.status === 'overdue' ? sum + row.amountPence : sum),
    0,
  )
  const paidMonthPence = invoices.reduce((sum, row) => {
    if (row.status !== 'paid' || !row.paidOn) return sum
    return monthKey(row.paidOn) === monthKeyToday ? sum + row.amountPence : sum
  }, 0)
  const overduePence = invoices.reduce(
    (sum, row) => (row.status === 'overdue' ? sum + row.amountPence : sum),
    0,
  )
  const issueDisabled = recipientId === '' || pending !== null

  return (
    <section className="invoice-page">
      <header className="invoice-head">
        <div>
          <h1>Invoices</h1>
          <p className="invoice-lead">Turn your income logs into professional invoices.</p>
        </div>
      </header>

      <form className="panel invoice-form" noValidate onSubmit={(event) => void onIssue(event)}>
        <div className="field">
          <label htmlFor="invoice-kind">Recipient kind</label>
          <select
            id="invoice-kind"
            name="recipientType"
            value={recipientKind}
            onChange={(event) => {
              setRecipientKind(event.target.value === 'client' ? 'client' : 'workplace')
              setRecipientId('')
              clearDraft()
            }}
          >
            <option value="workplace">Workplace</option>
            <option value="client">Client</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="invoice-recipient">Recipient</label>
          <select
            id="invoice-recipient"
            name="recipientId"
            value={recipientId}
            onChange={(event) => {
              setRecipientId(event.target.value)
              clearDraft()
            }}
          >
            <option value="">Choose a recipient</option>
            {recipients.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="invoice-period">Period</label>
          <select
            id="invoice-period"
            name="periodKind"
            value={periodKind}
            onChange={(event) => {
              const next = event.target.value
              setPeriodKind(next === 'week' || next === 'month' ? next : 'day')
              clearDraft()
            }}
          >
            <option value="day">Day</option>
            <option value="week">Week</option>
            <option value="month">Month</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="invoice-date">Period start</label>
          <input
            id="invoice-date"
            name="periodStart"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value)
              clearDraft()
            }}
          />
        </div>
        <div className="invoice-actions">
          <button
            className="quiet"
            type="button"
            disabled={pending !== null}
            aria-busy={pending === 'preview' || undefined}
            onClick={() => void onPreview()}
          >
            {pending === 'preview' ? 'Previewing…' : 'Preview'}
          </button>
          <button
            className="primary"
            type="submit"
            disabled={issueDisabled}
            aria-busy={pending === 'issue' || undefined}
          >
            {pending === 'issue' ? 'Issuing…' : 'Issue'}
          </button>
        </div>
        <FormError message={formError} />
      </form>

      {preview ? (
        <section className="panel invoice-preview" aria-live="polite">
          <h2>Preview</h2>
          <p className="invoice-preview-who">
            <span className="activity-title">{preview.recipientName}</span>
            {preview.recipientAddressLines.length > 0 ? (
              <span className="invoice-preview-address">
                {preview.recipientAddressLines.join(', ')}
              </span>
            ) : null}
            <span>{periodLabel(preview.periodStart, preview.periodEnd)}</span>
          </p>
          <ul className="invoice-lines">
            {preview.lines.map((line, index) => (
              <li key={`${line.occurredOn}-${line.description}-${index}`}>
                <span className="invoice-line-date">{displayDate(line.occurredOn)}</span>
                <span>{line.description}</span>
                <span className="num">{formatPounds(line.amountPence)}</span>
              </li>
            ))}
          </ul>
          <p className="invoice-total">
            <span>Total</span>
            <strong>{formatPounds(preview.amountPence)}</strong>
          </p>
        </section>
      ) : null}

      <div className="metric-grid">
        <article className="metric">
          <h2>Outstanding</h2>
          <p className="amount">{formatPounds(outstandingPence)}</p>
        </article>
        <article className="metric">
          <h2>Paid this month</h2>
          <p className="amount paid">{formatPounds(paidMonthPence)}</p>
        </article>
        <article className="metric">
          <h2>Overdue</h2>
          <p className="amount overdue">{formatPounds(overduePence)}</p>
        </article>
      </div>

      {invoices.length === 0 ? (
        <div className="panel invoice-empty">
          <p>There are no invoices yet.</p>
        </div>
      ) : (
        <section className="panel" aria-labelledby="invoice-table-heading">
          <h2 id="invoice-table-heading" className="sr-only">
            Invoices
          </h2>
          <div className="table-scroll">
            <table className="activity">
              <thead>
                <tr>
                  <th scope="col">Number</th>
                  <th scope="col">Recipient</th>
                  <th scope="col">Issued date</th>
                  <th scope="col">Due date</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="num">
                    Amount
                  </th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((row) => (
                  <tr key={row.id}>
                    <td className="invoice-number">{row.number}</td>
                    <td>{row.recipientName}</td>
                    <td>{displayDate(row.issuedOn)}</td>
                    <td>{displayDate(row.dueOn)}</td>
                    <td>
                      <span className={`status ${row.status}`}>{STATUS_LABEL[row.status]}</span>
                      {rowError?.id === row.id ? <FormError message={rowError.message} /> : null}
                    </td>
                    <td className="num">{formatPounds(row.amountPence)}</td>
                    <td className="open">
                      <div className="row-actions">
                        {row.status === 'sent' ? (
                          <button
                            type="button"
                            className="quiet"
                            disabled={payingId !== null || downloadingId !== null}
                            aria-busy={payingId === row.id || undefined}
                            onClick={() => void markPaid(row.id)}
                          >
                            {payingId === row.id ? 'Paying…' : 'Mark paid'}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="quiet"
                          disabled={payingId !== null || downloadingId !== null}
                          aria-busy={downloadingId === row.id || undefined}
                          onClick={() => void downloadPdf(row)}
                        >
                          {downloadingId === row.id ? 'Downloading…' : 'Download PDF'}
                        </button>
                      </div>
                    </td>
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

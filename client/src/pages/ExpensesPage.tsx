import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { ApiError, api } from '../api.ts'
import { FormError } from '../FormError.tsx'
import { browserDateToApi, displayDate, formatPounds, penceFromParts } from '../format.ts'
import { TaxYearSelect } from '../TaxYearSelect.tsx'
import {
  defaultExpenseDateInput,
  taxYearLabel,
  taxYearOfApiDate,
  taxYearWindow,
} from '../tax-year.ts'
import { useTaxYear } from '../useTaxYear.ts'

type ExpenseTreatment = 'allowable' | 'business_share' | 'not_allowable'

type ExpenseCategoryInfo = {
  id: string
  label: string
  treatment: ExpenseTreatment
  hint: string
}

type ExpenseRow = {
  id: number
  occurredOn: string
  payee: string
  detail: string
  amountPence: number
  category: string
  treatment: ExpenseTreatment
  hasReceipt: boolean
}

type ExpenseList = {
  taxYear: string
  categories: ExpenseCategoryInfo[]
  rows: ExpenseRow[]
}

type ReceiptSaved = {
  contentType: string
}

type ReceiptLink = {
  url: string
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

function londonTodayApi(): string {
  const { day, month, year } = londonParts()
  return `${day}-${month}-${year}`
}

function londonMonthKey(): string {
  const { month, year } = londonParts()
  return `${year}-${month}`
}

function rowMonthKey(occurredOn: string): string | null {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(occurredOn)
  if (!match) return null
  return `${match[3]}-${match[2]}`
}

function parsePart(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') return 0
  if (!/^\d+$/.test(trimmed)) return null
  const number = Number(trimmed)
  if (!Number.isSafeInteger(number)) return null
  return number
}

function formatExpense(pence: number): string {
  return `−${formatPounds(pence)}`
}

const CATEGORY_GROUPS: { treatment: ExpenseTreatment; label: string }[] = [
  { treatment: 'allowable', label: 'Allowable in full' },
  { treatment: 'business_share', label: 'Business share only' },
]

function treatmentLabel(treatment: ExpenseTreatment): string {
  if (treatment === 'business_share') return 'Business share'
  if (treatment === 'not_allowable') return 'Not deductible'
  return 'Allowable'
}

function treatmentClass(treatment: ExpenseTreatment): string {
  if (treatment === 'business_share') return 'status share'
  if (treatment === 'not_allowable') return 'status blocked'
  return 'status allowable'
}

export function ExpensesPage() {
  const { taxYear, years, setTaxYear } = useTaxYear()
  const payeeRef = useRef<HTMLInputElement>(null)
  const [expenses, setExpenses] = useState<ExpenseList | null>(null)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const [date, setDate] = useState(() => defaultExpenseDateInput(taxYear))
  const [payee, setPayee] = useState('')
  const [category, setCategory] = useState('')
  const [detail, setDetail] = useState('')
  const [pounds, setPounds] = useState('')
  const [pence, setPence] = useState('')
  const [formError, setFormError] = useState('')
  const [pending, setPending] = useState(false)
  const [attachingId, setAttachingId] = useState<number | null>(null)
  const [receiptError, setReceiptError] = useState<{ id: number; message: string } | null>(null)
  const [categoryError, setCategoryError] = useState<{ id: number; message: string } | null>(null)
  const [savingCategoryId, setSavingCategoryId] = useState<number | null>(null)
  const [previews, setPreviews] = useState<Record<number, string>>({})

  useEffect(() => {
    let gone = false
    setLoading(true)
    setLoadError('')
    setDate(defaultExpenseDateInput(taxYear))
    api<ExpenseList>(`/expenses?taxYear=${taxYear}`)
      .then((list) => {
        if (!gone) setExpenses(list)
      })
      .catch((err: unknown) => {
        if (gone || (err instanceof ApiError && err.status === 401)) return
        setExpenses(null)
        setLoadError(err instanceof ApiError ? err.message : 'Could not load expenses')
      })
      .finally(() => {
        if (!gone) setLoading(false)
      })
    return () => {
      gone = true
    }
  }, [taxYear])

  async function reloadList(): Promise<ExpenseList> {
    const list = await api<ExpenseList>(`/expenses?taxYear=${taxYear}`)
    setExpenses(list)
    return list
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const occurredOn = date === '' ? londonTodayApi() : browserDateToApi(date)
    const payeeName = payee.trim()
    const detailText = detail.trim()
    const poundPart = parsePart(pounds)
    const pencePart = parsePart(pence)

    if (!occurredOn) {
      setFormError('Enter a valid date.')
      return
    }
    if (payeeName === '') {
      setFormError('Enter a payee.')
      return
    }
    if (category === '') {
      setFormError('Choose an expense type.')
      return
    }
    if (detailText === '') {
      setFormError('Enter a detail.')
      return
    }
    if (poundPart === null || pencePart === null) {
      setFormError('Enter pounds and pence as whole numbers.')
      return
    }
    if (pencePart > 99) {
      setFormError('Pence are from 0 to 99.')
      return
    }
    if (poundPart === 0 && pencePart === 0) {
      setFormError('The amount is still empty.')
      return
    }

    setPending(true)
    setFormError('')
    try {
      const created = await api<ExpenseRow>('/expenses', {
        method: 'POST',
        body: {
          occurredOn,
          payee: payeeName,
          detail: detailText,
          amountPence: penceFromParts(poundPart, pencePart),
          category,
        },
      })
      const createdYear = taxYearOfApiDate(created.occurredOn)
      if (createdYear !== null && createdYear !== taxYear) {
        setTaxYear(createdYear)
      } else {
        try {
          await reloadList()
        } catch {
          setExpenses((current) =>
            current
              ? {
                  ...current,
                  rows: [created, ...current.rows.filter((row) => row.id !== created.id)],
                }
              : { taxYear: taxYearLabel(taxYear), categories: [], rows: [created] },
          )
        }
      }
      setDate(defaultExpenseDateInput(createdYear ?? taxYear))
      setPayee('')
      setCategory('')
      setDetail('')
      setPounds('')
      setPence('')
      payeeRef.current?.focus()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not save this expense')
    } finally {
      setPending(false)
    }
  }

  async function changeCategory(rowId: number, next: string) {
    if (next === '' || savingCategoryId !== null) return
    setSavingCategoryId(rowId)
    setCategoryError(null)
    try {
      await api<ExpenseRow>(`/expenses/${rowId}`, {
        method: 'PATCH',
        body: { category: next },
      })
      await reloadList()
    } catch (err) {
      setCategoryError({
        id: rowId,
        message: err instanceof ApiError ? err.message : 'Could not change this expense type',
      })
    } finally {
      setSavingCategoryId(null)
    }
  }

  async function attach(rowId: number, file: File) {
    setAttachingId(rowId)
    setReceiptError(null)
    const body = new FormData()
    body.append('file', file)
    try {
      const saved = await api<ReceiptSaved>(`/expenses/${rowId}/receipt`, {
        method: 'POST',
        form: body,
      })
      try {
        await reloadList()
      } catch {
        setExpenses((current) =>
          current
            ? {
                ...current,
                rows: current.rows.map((row) =>
                  row.id === rowId ? { ...row, hasReceipt: true } : row,
                ),
              }
            : current,
        )
      }
      if (saved.contentType.startsWith('image/')) {
        try {
          const link = await api<ReceiptLink>(`/expenses/${rowId}/receipt`)
          setPreviews((current) => ({ ...current, [rowId]: link.url }))
        } catch {
          // The file is saved. Opening it stays a separate action.
        }
      } else {
        setPreviews((current) => {
          if (!(rowId in current)) return current
          const next = { ...current }
          delete next[rowId]
          return next
        })
      }
    } catch (err) {
      setReceiptError({
        id: rowId,
        message: err instanceof ApiError ? err.message : 'Could not attach the receipt',
      })
    } finally {
      setAttachingId(null)
    }
  }

  function onReceiptFile(rowId: number, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) void attach(rowId, file)
  }

  async function openReceipt(rowId: number) {
    const tab = window.open('', 'theratax-receipt')
    setReceiptError(null)
    try {
      const link = await api<ReceiptLink>(`/expenses/${rowId}/receipt`)
      if (tab) {
        tab.location.replace(link.url)
        return
      }
      const anchor = document.createElement('a')
      anchor.href = link.url
      anchor.target = 'theratax-receipt'
      document.body.append(anchor)
      anchor.click()
      anchor.remove()
    } catch (err) {
      tab?.close()
      setReceiptError({
        id: rowId,
        message: err instanceof ApiError ? err.message : 'Could not open the receipt',
      })
    }
  }

  const yearWindow = taxYearWindow(taxYear)
  const yearRange = `${displayDate(yearWindow.periodStart)} – ${displayDate(yearWindow.periodEnd)}`
  const header = (
    <header className="expense-head">
      <div>
        <h1>Expenses</h1>
        <p className="expense-range">{yearRange}</p>
      </div>
      <TaxYearSelect
        id="expense-tax-year"
        taxYear={taxYear}
        years={years}
        onChange={setTaxYear}
      />
    </header>
  )

  if (loading || !expenses) {
    return (
      <section className="expense-page">
        {header}
        {loadError ? <FormError message={loadError} /> : <p className="notice">Loading…</p>}
      </section>
    )
  }

  const yearPence = expenses.rows.reduce((sum, row) => sum + row.amountPence, 0)
  const monthKey = londonMonthKey()
  const monthPence = expenses.rows.reduce(
    (sum, row) => (rowMonthKey(row.occurredOn) === monthKey ? sum + row.amountPence : sum),
    0,
  )
  const filed = expenses.rows.filter((row) => row.hasReceipt).length

  return (
    <section className="expense-page">
      {header}

      <form className="panel expense-form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <div className="field">
          <label htmlFor="expense-date">Date</label>
          <input
            id="expense-date"
            name="occurredOn"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value)
              setFormError('')
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="expense-category">Type</label>
          <select
            id="expense-category"
            name="category"
            value={category}
            aria-describedby={category === '' ? undefined : 'expense-category-hint'}
            onChange={(event) => {
              setCategory(event.target.value)
              setFormError('')
            }}
          >
            <option value="">Choose a type</option>
            {CATEGORY_GROUPS.map((group) => (
              <optgroup key={group.treatment} label={group.label}>
                {expenses.categories
                  .filter((item) => item.treatment === group.treatment)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="expense-payee">Payee</label>
          <input
            ref={payeeRef}
            id="expense-payee"
            name="payee"
            type="text"
            autoComplete="off"
            value={payee}
            onChange={(event) => {
              setPayee(event.target.value)
              setFormError('')
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="expense-detail">Detail</label>
          <input
            id="expense-detail"
            name="detail"
            type="text"
            autoComplete="off"
            value={detail}
            onChange={(event) => {
              setDetail(event.target.value)
              setFormError('')
            }}
          />
        </div>
        <div className="expense-money">
          <div className="field">
            <label htmlFor="expense-pounds">Pounds</label>
            <input
              id="expense-pounds"
              name="pounds"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              value={pounds}
              onChange={(event) => {
                setPounds(event.target.value.replace(/\D/g, '').slice(0, 7))
                setFormError('')
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="expense-pence">Pence</label>
            <input
              id="expense-pence"
              name="pence"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              value={pence}
              onChange={(event) => {
                setPence(event.target.value.replace(/\D/g, '').slice(0, 3))
                setFormError('')
              }}
            />
          </div>
          <button className="primary" type="submit" disabled={pending} aria-busy={pending || undefined}>
            Save
          </button>
        </div>
        {category === '' ? null : (
          <p id="expense-category-hint" className="expense-hint">
            {expenses.categories.find((item) => item.id === category)?.hint}
          </p>
        )}
        <FormError message={formError} />
      </form>

      <div className="metric-grid">
        <article className="metric">
          <h2>Logged</h2>
          <p className="amount spent">{formatPounds(yearPence)}</p>
          <p className="sub">Everything saved this year</p>
        </article>
        <article className="metric">
          <h2>This month</h2>
          <p className="amount spent">{formatPounds(monthPence)}</p>
          <p className="sub">Logged this month</p>
        </article>
        <article className="metric">
          <h2>Receipts</h2>
          <p className="amount">
            {filed} / {expenses.rows.length}
          </p>
        </article>
      </div>

      {expenses.rows.length === 0 ? (
        <div className="panel expense-empty">
          <p>There are no expenses this year yet.</p>
        </div>
      ) : (
        <section className="panel" aria-labelledby="expense-table-heading">
          <h2 id="expense-table-heading" className="sr-only">
            Expenses for {expenses.taxYear}
          </h2>
          <div className="table-scroll expense-list">
            <table className="activity">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Payee</th>
                  <th scope="col">Detail</th>
                  <th scope="col">Type</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="num">
                    Amount
                  </th>
                  <th scope="col">
                    <span className="sr-only">Receipt</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {expenses.rows.map((row) => (
                  <tr key={row.id}>
                    <td data-label="Date">{displayDate(row.occurredOn)}</td>
                    <td data-label="Payee">
                      <span className="activity-title">{row.payee}</span>
                      {previews[row.id] ? (
                        <img
                          className="receipt-preview"
                          src={previews[row.id]}
                          alt={`${row.payee} receipt`}
                        />
                      ) : null}
                    </td>
                    <td data-label="Detail">{row.detail}</td>
                    <td data-label="Type">
                      <div className="expense-type">
                        <select
                          aria-label={`Type for ${row.payee}`}
                          value={row.category}
                          disabled={savingCategoryId === row.id}
                          onChange={(event) => void changeCategory(row.id, event.target.value)}
                        >
                          {CATEGORY_GROUPS.map((group) => (
                            <optgroup key={group.treatment} label={group.label}>
                              {expenses.categories
                                .filter((item) => item.treatment === group.treatment)
                                .map((item) => (
                                  <option key={item.id} value={item.id}>
                                    {item.label}
                                  </option>
                                ))}
                            </optgroup>
                          ))}
                        </select>
                        {row.treatment === 'allowable' ? null : (
                          <span className={treatmentClass(row.treatment)}>{treatmentLabel(row.treatment)}</span>
                        )}
                        {categoryError?.id === row.id ? <FormError message={categoryError.message} /> : null}
                      </div>
                    </td>
                    <td data-label="Status">
                      <span className={row.hasReceipt ? 'status filed' : 'status needed'}>
                        {row.hasReceipt ? 'Receipt filed' : 'Receipt needed'}
                      </span>
                      {receiptError?.id === row.id ? <FormError message={receiptError.message} /> : null}
                    </td>
                    <td className="num negative" data-label="Amount">
                      {formatExpense(row.amountPence)}
                    </td>
                    <td className="open" data-label="Receipt">
                      <div className="row-actions">
                        <label className="quiet">
                          {attachingId === row.id ? 'Attaching…' : 'Attach receipt'}
                          <input
                            type="file"
                            accept=".jpg,.png,.webp,.pdf"
                            className="sr-only"
                            disabled={attachingId === row.id}
                            onChange={(event) => onReceiptFile(row.id, event)}
                          />
                        </label>
                        <label className="quiet">
                          {attachingId === row.id ? 'Attaching…' : 'Take photo'}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            capture="environment"
                            className="sr-only"
                            disabled={attachingId === row.id}
                            onChange={(event) => onReceiptFile(row.id, event)}
                          />
                        </label>
                        {row.hasReceipt ? (
                          <button type="button" className="quiet" onClick={() => void openReceipt(row.id)}>
                            Open
                          </button>
                        ) : null}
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

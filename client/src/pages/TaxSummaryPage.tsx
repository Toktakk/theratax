import { useEffect, useState, type FormEvent } from 'react'
import { ApiError, api } from '../api.ts'
import { FormError } from '../FormError.tsx'
import { formatPounds, penceFromParts } from '../format.ts'
import { TaxYearSelect } from '../TaxYearSelect.tsx'
import { taxYearKeyDates, taxYearLabel } from '../tax-year.ts'
import { useTaxYear } from '../useTaxYear.ts'

type TaxSummary = {
  taxYear: string
  incomePence: number
  allowableExpensesPence: number
  netProfitPence: number
  taxableProfitPence: number
  incomeTaxPence: number
  class4NationalInsurancePence: number
  estimatedTaxOwedPence: number
  taxSetAsidePence: number
  assumptions: string[]
  disclaimer: string
}

type SetAsideSaved = {
  taxSetAsidePence: number
}

function namedPersonalAllowance(assumptions: string[]): string {
  const sentence = assumptions[1] ?? ''
  const match = /personal allowance of (£[\d,]+(?:\.\d{2})?)/.exec(sentence)
  return match?.[1] ?? sentence
}

/** One decimal place. Profit that is not positive is 0.0%. */
function effectiveRate(owedPence: number, netProfitPence: number): string {
  if (netProfitPence <= 0) return '0.0%'
  const scaled = owedPence * 1000
  const negative = scaled < 0
  const abs = Math.abs(scaled)
  const quotient = Math.trunc(abs / netProfitPence)
  const remainder = abs % netProfitPence
  const rounded = remainder * 2 >= netProfitPence ? quotient + 1 : quotient
  const tenths = negative ? -rounded : rounded
  const sign = tenths < 0 ? '-' : ''
  const absTenths = Math.abs(tenths)
  const whole = Math.trunc(absTenths / 10)
  const fraction = absTenths % 10
  return `${sign}${whole}.${fraction}%`
}

/** Saved set-aside against tax owed, capped at 100%. Tax of 0 leaves the bar empty. */
function setAsideShare(setAsidePence: number, owedPence: number): number {
  if (owedPence <= 0) return 0
  const share = (Math.max(0, setAsidePence) / owedPence) * 100
  return Math.min(100, share)
}

function splitPence(total: number): { pounds: string; pence: string } {
  const safe = Number.isFinite(total) ? Math.max(0, Math.trunc(total)) : 0
  return {
    pounds: String(Math.trunc(safe / 100)),
    pence: String(safe % 100).padStart(2, '0'),
  }
}

function parsePart(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') return 0
  if (!/^\d+$/.test(trimmed)) return null
  const number = Number(trimmed)
  if (!Number.isSafeInteger(number)) return null
  return number
}

export function TaxSummaryPage() {
  const { taxYear, years, setTaxYear } = useTaxYear()
  const [summary, setSummary] = useState<TaxSummary | null>(null)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const [pounds, setPounds] = useState('')
  const [pence, setPence] = useState('')
  const [formError, setFormError] = useState('')
  const [savedNote, setSavedNote] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    let gone = false
    setLoading(true)
    setLoadError('')
    setSummary(null)
    api<TaxSummary>(`/tax/summary?taxYear=${taxYear}`)
      .then((figures) => {
        if (gone) return
        const parts = splitPence(figures.taxSetAsidePence)
        setSummary(figures)
        setPounds(parts.pounds)
        setPence(parts.pence)
      })
      .catch((err: unknown) => {
        if (gone || (err instanceof ApiError && err.status === 401)) return
        setSummary(null)
        setLoadError(err instanceof ApiError ? err.message : 'Could not load the tax summary')
      })
      .finally(() => {
        if (!gone) setLoading(false)
      })
    return () => {
      gone = true
    }
  }, [taxYear])

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !summary) return

    const poundPart = parsePart(pounds)
    const pencePart = parsePart(pence)
    if (poundPart === null || pencePart === null) {
      setFormError('Enter pounds and pence as whole numbers.')
      setSavedNote('')
      return
    }
    if (pencePart > 99) {
      setFormError('Pence are from 0 to 99.')
      setSavedNote('')
      return
    }

    setPending(true)
    setFormError('')
    setSavedNote('')
    try {
      const saved = await api<SetAsideSaved>('/users/me/tax-set-aside', {
        method: 'PATCH',
        body: { taxSetAsidePence: penceFromParts(poundPart, pencePart) },
      })
      const parts = splitPence(saved.taxSetAsidePence)
      setSummary({ ...summary, taxSetAsidePence: saved.taxSetAsidePence })
      setPounds(parts.pounds)
      setPence(parts.pence)
      setSavedNote('Saved.')
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not save the amount set aside')
    } finally {
      setPending(false)
    }
  }

  const keyDates = taxYearKeyDates(taxYear)
  const heading = (
    <header className="tax-heading">
      <p className="gold-line">HMRC estimate</p>
      <div className="tax-heading-row">
        <div>
          <h1>Tax summary</h1>
          <p className="lead">
            This is an estimate for {summary?.taxYear ?? taxYearLabel(taxYear)}.
          </p>
        </div>
        <TaxYearSelect
          id="tax-summary-year"
          taxYear={taxYear}
          years={years}
          onChange={setTaxYear}
        />
      </div>
    </header>
  )

  if (loading || !summary) {
    return (
      <section className="tax-page">
        {heading}
        {loadError ? <FormError message={loadError} /> : <p className="notice">Loading…</p>}
      </section>
    )
  }

  const share = setAsideShare(summary.taxSetAsidePence, summary.estimatedTaxOwedPence)
  const shortfall = summary.estimatedTaxOwedPence - summary.taxSetAsidePence
  const allowance = namedPersonalAllowance(summary.assumptions)
  const rows = [
    { label: 'Income', value: formatPounds(summary.incomePence) },
    { label: 'Allowable expenses', value: formatPounds(summary.allowableExpensesPence) },
    { label: 'Net profit', value: formatPounds(summary.netProfitPence) },
    { label: 'Personal allowance', value: allowance },
    { label: 'Taxable profit', value: formatPounds(summary.taxableProfitPence) },
  ]

  return (
    <section className="tax-page">
      {heading}

      <p className="tax-warning" role="note">
        {summary.disclaimer}
      </p>

      <div className="tax-hero">
        <p className="tax-owed">{formatPounds(summary.estimatedTaxOwedPence)}</p>
        <p className="tax-owed-note">Income Tax + Class 4 National Insurance</p>
      </div>

      <div className="metric-grid">
        <article className="metric">
          <h2>Effective rate</h2>
          <p className="amount">
            {effectiveRate(summary.estimatedTaxOwedPence, summary.netProfitPence)}
          </p>
        </article>
        <article className="metric">
          <h2>Taxable profit</h2>
          <p className="amount">{formatPounds(summary.taxableProfitPence)}</p>
        </article>
        <article className="metric">
          <h2>Income Tax</h2>
          <p className="amount">{formatPounds(summary.incomeTaxPence)}</p>
        </article>
        <article className="metric">
          <h2>Class 4</h2>
          <p className="amount">{formatPounds(summary.class4NationalInsurancePence)}</p>
        </article>
      </div>

      <section className="panel" aria-labelledby="set-aside-heading">
        <h2 id="set-aside-heading">Money set aside</h2>
        <form noValidate onSubmit={(event) => void onSave(event)}>
          <div className="set-aside-fields">
            <div className="field">
              <label htmlFor="set-aside-pounds">Pounds</label>
              <input
                id="set-aside-pounds"
                name="pounds"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                spellCheck={false}
                value={pounds}
                onChange={(event) => {
                  setPounds(event.target.value.replace(/\D/g, '').slice(0, 7))
                  setFormError('')
                  setSavedNote('')
                }}
              />
            </div>
            <div className="field">
              <label htmlFor="set-aside-pence">Pence</label>
              <input
                id="set-aside-pence"
                name="pence"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                spellCheck={false}
                value={pence}
                onChange={(event) => {
                  setPence(event.target.value.replace(/\D/g, '').slice(0, 2))
                  setFormError('')
                  setSavedNote('')
                }}
              />
            </div>
            <button className="primary" type="submit" disabled={pending} aria-busy={pending || undefined}>
              Save
            </button>
          </div>
          <FormError message={formError} />
          {savedNote ? (
            <p className="tax-saved" role="status">
              {savedNote}
            </p>
          ) : null}
          <div
            className="track"
            role="progressbar"
            aria-label="Money set aside"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(share)}
          >
            <span style={{ width: `${share}%` }} />
          </div>
          {shortfall > 0 ? (
            <div className="set-aside-short">
              <p className="set-aside-gap">{formatPounds(shortfall)} still to set aside.</p>
              <p>Set aside the rest before {keyDates.fileAndPay}.</p>
            </div>
          ) : null}
        </form>
      </section>

      <section className="panel" aria-labelledby="calc-heading">
        <h2 id="calc-heading">How we calculated it</h2>
        <dl className="tax-calc">
          {rows.map((row) => (
            <div key={row.label}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="panel" aria-labelledby="assumptions-heading">
        <h2 id="assumptions-heading">Assumptions</h2>
        <ol className="tax-assumptions">
          {summary.assumptions.map((paragraph) => (
            <li key={paragraph}>{paragraph}</li>
          ))}
        </ol>
      </section>

      <section className="panel" aria-labelledby="dates-heading">
        <h2 id="dates-heading">Key dates</h2>
        <ul className="tax-dates">
          <li>
            <time>{keyDates.yearEnds}</time>
            <span>The tax year ends</span>
          </li>
          <li>
            <time>{keyDates.fileAndPay}</time>
            <span>File online and pay</span>
          </li>
          <li>
            <time>{keyDates.secondPayment}</time>
            <span>The second payment on account, if there is one</span>
          </li>
        </ul>
      </section>
    </section>
  )
}

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ApiError, api } from '../api.ts'
import { FormError } from '../FormError.tsx'
import { penceFromParts } from '../format.ts'

type Named = {
  id: number
  name: string
}

type Workplace = Named & {
  addressLine1: string | null
  addressLine2: string | null
  city: string | null
  postcode: string | null
}

type AddressDraft = {
  addressLine1: string
  addressLine2: string
  city: string
  postcode: string
}

type TreatmentType = Named & {
  hourlyRatePence: number
}

type AdditionalFee = Named & {
  amountPence: number
}

type PayRules = {
  weekdayGuaranteePence: number
  weekendGuaranteePence: number
}

type Directory = {
  workplaces: Workplace[]
  clients: Named[]
  treatmentTypes: TreatmentType[]
  additionalFees: AdditionalFee[]
  payRules: PayRules
}

type AmountKey = 'hourlyRatePence' | 'amountPence'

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

function readMoney(
  pounds: string,
  pence: string,
): { ok: true; pence: number } | { ok: false; message: string } {
  const poundPart = parsePart(pounds)
  const pencePart = parsePart(pence)
  if (poundPart === null || pencePart === null) {
    return { ok: false, message: 'Enter pounds and pence as whole numbers.' }
  }
  if (pencePart > 99) {
    return { ok: false, message: 'Pence are from 0 to 99.' }
  }
  return { ok: true, pence: penceFromParts(poundPart, pencePart) }
}

function failure(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback
}

function unauthorized(err: unknown): boolean {
  return err instanceof ApiError && err.status === 401
}

function digits(value: string, max: number): string {
  return value.replace(/\D/g, '').slice(0, max)
}

function Section({
  id,
  title,
  helper,
  children,
}: {
  id: string
  title: string
  helper: string
  children: ReactNode
}) {
  return (
    <section className="panel directory-block" aria-labelledby={id}>
      <div className="directory-intro">
        <h2 id={id}>{title}</h2>
        <p className="helper">{helper}</p>
      </div>
      {children}
    </section>
  )
}

function AmountFields({
  poundsId,
  penceId,
  pounds,
  pence,
  poundsLabel,
  penceLabel,
  suffix,
  disabled,
  onPounds,
  onPence,
}: {
  poundsId: string
  penceId: string
  pounds: string
  pence: string
  poundsLabel: string
  penceLabel: string
  suffix?: string
  disabled?: boolean
  onPounds: (value: string) => void
  onPence: (value: string) => void
}) {
  return (
    <div className="amount-inputs">
      <span className="pound" aria-hidden="true">
        £
      </span>
      <label className="sr-only" htmlFor={poundsId}>
        {poundsLabel}
      </label>
      <input
        id={poundsId}
        name={poundsId}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        value={pounds}
        onChange={(event) => onPounds(digits(event.target.value, 7))}
      />
      <span className="dot" aria-hidden="true">
        .
      </span>
      <label className="sr-only" htmlFor={penceId}>
        {penceLabel}
      </label>
      <input
        className="pence"
        id={penceId}
        name={penceId}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        value={pence}
        onChange={(event) => onPence(digits(event.target.value, 3))}
      />
      {suffix ? (
        <span className="amount-suffix" aria-hidden="true">
          {suffix}
        </span>
      ) : null}
    </div>
  )
}

function blankAddress(): AddressDraft {
  return { addressLine1: '', addressLine2: '', city: '', postcode: '' }
}

function addressFrom(row: Workplace): AddressDraft {
  return {
    addressLine1: row.addressLine1 ?? '',
    addressLine2: row.addressLine2 ?? '',
    city: row.city ?? '',
    postcode: row.postcode ?? '',
  }
}

function WorkplaceAddressFields({
  idPrefix,
  address,
  disabled,
  onChange,
}: {
  idPrefix: string
  address: AddressDraft
  disabled: boolean
  onChange: (next: AddressDraft) => void
}) {
  function setField(key: keyof AddressDraft, value: string) {
    onChange({ ...address, [key]: value })
  }

  return (
    <>
      <div className="field field-span">
        <label htmlFor={`${idPrefix}-address-1`}>Address line 1</label>
        <input
          id={`${idPrefix}-address-1`}
          name="address-line-1"
          type="text"
          autoComplete="off"
          disabled={disabled}
          value={address.addressLine1}
          onChange={(event) => setField('addressLine1', event.target.value)}
        />
      </div>
      <div className="field field-span">
        <label htmlFor={`${idPrefix}-address-2`}>Address line 2</label>
        <input
          id={`${idPrefix}-address-2`}
          name="address-line-2"
          type="text"
          autoComplete="off"
          disabled={disabled}
          value={address.addressLine2}
          onChange={(event) => setField('addressLine2', event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-city`}>City</label>
        <input
          id={`${idPrefix}-city`}
          name="city"
          type="text"
          autoComplete="off"
          disabled={disabled}
          value={address.city}
          onChange={(event) => setField('city', event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-postcode`}>Postcode</label>
        <input
          id={`${idPrefix}-postcode`}
          name="postcode"
          type="text"
          autoComplete="off"
          disabled={disabled}
          value={address.postcode}
          onChange={(event) => setField('postcode', event.target.value)}
        />
      </div>
    </>
  )
}

function AddWorkplaceForm({ onAdded }: { onAdded: () => Promise<void> }) {
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [address, setAddress] = useState(blankAddress())
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const text = name.trim()
    if (text === '') {
      setError('Enter a name.')
      return
    }
    setPending(true)
    setError('')
    try {
      await api('/workplaces', {
        method: 'POST',
        body: {
          name: text,
          addressLine1: address.addressLine1.trim(),
          addressLine2: address.addressLine2.trim(),
          city: address.city.trim(),
          postcode: address.postcode.trim(),
        },
      })
      setName('')
      setAddress(blankAddress())
      await onAdded()
      nameRef.current?.focus()
    } catch (err) {
      if (!unauthorized(err)) setError(failure(err, 'Could not save this workplace'))
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="directory-add workplace" noValidate onSubmit={(event) => void onSubmit(event)}>
      <div className="field field-span">
        <label htmlFor="workplace-new-name">Name</label>
        <input
          ref={nameRef}
          id="workplace-new-name"
          name="name"
          type="text"
          autoComplete="off"
          disabled={pending}
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setError('')
          }}
        />
      </div>
      <WorkplaceAddressFields
        idPrefix="workplace-new"
        address={address}
        disabled={pending}
        onChange={(next) => {
          setAddress(next)
          setError('')
        }}
      />
      <button className="primary" type="submit" disabled={pending} aria-busy={pending || undefined}>
        Add
      </button>
      <FormError message={error} />
    </form>
  )
}

function WorkplaceRow({ row, onChanged }: { row: Workplace; onChanged: () => Promise<void> }) {
  const [name, setName] = useState(row.name)
  const [address, setAddress] = useState(() => addressFrom(row))
  const [error, setError] = useState('')
  const [pending, setPending] = useState<'save' | 'delete' | null>(null)
  const busy = pending !== null
  const nameId = `workplace-name-${row.id}`
  const labelName = name.trim() || row.name

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const text = name.trim()
    if (text === '') {
      setError('Enter a name.')
      return
    }
    const nextAddress = {
      addressLine1: address.addressLine1.trim(),
      addressLine2: address.addressLine2.trim(),
      city: address.city.trim(),
      postcode: address.postcode.trim(),
    }
    setPending('save')
    setError('')
    try {
      await api(`/workplaces/${row.id}`, {
        method: 'PATCH',
        body: { name: text, ...nextAddress },
      })
      setName(text)
      setAddress(nextAddress)
      await onChanged()
    } catch (err) {
      if (!unauthorized(err)) setError(failure(err, 'Could not save this workplace'))
    } finally {
      setPending(null)
    }
  }

  async function onDelete() {
    if (busy) return
    setPending('delete')
    setError('')
    try {
      await api(`/workplaces/${row.id}`, { method: 'DELETE' })
      await onChanged()
    } catch (err) {
      if (!unauthorized(err)) setError(failure(err, 'Could not delete this workplace'))
    } finally {
      setPending(null)
    }
  }

  return (
    <li>
      <form
        className="directory-row workplace"
        aria-label={row.name}
        noValidate
        onSubmit={(event) => void onSave(event)}
      >
        <div className="field field-span">
          <label htmlFor={nameId}>Name</label>
          <input
            id={nameId}
            name="name"
            type="text"
            autoComplete="off"
            disabled={busy}
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setError('')
            }}
          />
        </div>
        <WorkplaceAddressFields
          idPrefix={`workplace-${row.id}`}
          address={address}
          disabled={busy}
          onChange={(next) => {
            setAddress(next)
            setError('')
          }}
        />
        <div className="row-actions">
          <button className="quiet" type="submit" disabled={busy} aria-busy={pending === 'save' || undefined}>
            Save
          </button>
          <button
            className="quiet danger"
            type="button"
            disabled={busy}
            aria-busy={pending === 'delete' || undefined}
            aria-label={`Delete ${labelName}`}
            onClick={() => void onDelete()}
          >
            Delete
          </button>
        </div>
        <FormError message={error} />
      </form>
    </li>
  )
}

function AddNameForm({ path, onAdded }: { path: string; onAdded: () => Promise<void> }) {
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const fieldId = `${path.slice(1)}-name`

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const text = name.trim()
    if (text === '') {
      setError('Enter a name.')
      return
    }
    setPending(true)
    setError('')
    try {
      await api(path, { method: 'POST', body: { name: text } })
      setName('')
      await onAdded()
      nameRef.current?.focus()
    } catch (err) {
      if (!unauthorized(err)) setError(failure(err, 'Could not save this name'))
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="directory-add" noValidate onSubmit={(event) => void onSubmit(event)}>
      <div className="field">
        <label htmlFor={fieldId}>Name</label>
        <input
          ref={nameRef}
          id={fieldId}
          name="name"
          type="text"
          autoComplete="off"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setError('')
          }}
        />
      </div>
      <button className="primary" type="submit" disabled={pending} aria-busy={pending || undefined}>
        Add
      </button>
      <FormError message={error} />
    </form>
  )
}

function AddAmountForm({
  idPrefix,
  path,
  amountKey,
  amountLabel,
  suffix,
  allowZero,
  onAdded,
}: {
  idPrefix: string
  path: string
  amountKey: AmountKey
  amountLabel: string
  suffix?: string
  allowZero: boolean
  onAdded: () => Promise<void>
}) {
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [pounds, setPounds] = useState('')
  const [pence, setPence] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const text = name.trim()
    if (text === '') {
      setError('Enter a name.')
      return
    }
    const money = readMoney(pounds, pence)
    if (!money.ok) {
      setError(money.message)
      return
    }
    if (!allowZero && money.pence === 0) {
      setError('Enter a rate greater than £0.')
      return
    }
    setPending(true)
    setError('')
    try {
      await api(path, {
        method: 'POST',
        body: { name: text, [amountKey]: money.pence },
      })
      setName('')
      setPounds('')
      setPence('')
      await onAdded()
      nameRef.current?.focus()
    } catch (err) {
      if (!unauthorized(err)) setError(failure(err, 'Could not save this row'))
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="directory-add money" noValidate onSubmit={(event) => void onSubmit(event)}>
      <div className="field">
        <label htmlFor={`${idPrefix}-name`}>Name</label>
        <input
          ref={nameRef}
          id={`${idPrefix}-name`}
          name="name"
          type="text"
          autoComplete="off"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setError('')
          }}
        />
      </div>
      <div className="field">
        <span className="field-label">{amountLabel}</span>
        <AmountFields
          poundsId={`${idPrefix}-pounds`}
          penceId={`${idPrefix}-pence`}
          pounds={pounds}
          pence={pence}
          poundsLabel={`${amountLabel} pounds`}
          penceLabel={`${amountLabel} pence`}
          suffix={suffix}
          disabled={pending}
          onPounds={(value) => {
            setPounds(value)
            setError('')
          }}
          onPence={(value) => {
            setPence(value)
            setError('')
          }}
        />
      </div>
      <button className="primary" type="submit" disabled={pending} aria-busy={pending || undefined}>
        Add
      </button>
      <FormError message={error} />
    </form>
  )
}

function EditableRow({
  id,
  savedName,
  path,
  amount,
  amountKey,
  amountLabel,
  suffix,
  allowZero,
  onChanged,
}: {
  id: number
  savedName: string
  path: string
  amount?: number
  amountKey?: AmountKey
  amountLabel?: string
  suffix?: string
  allowZero?: boolean
  onChanged: () => Promise<void>
}) {
  const [name, setName] = useState(savedName)
  const initial = splitPence(amount ?? 0)
  const [pounds, setPounds] = useState(initial.pounds)
  const [pence, setPence] = useState(initial.pence)
  const [error, setError] = useState('')
  const [pending, setPending] = useState<'save' | 'delete' | null>(null)
  const nameId = `${path.slice(1)}-name-${id}`
  const busy = pending !== null

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const text = name.trim()
    if (text === '') {
      setError('Enter a name.')
      return
    }
    const body: { name: string; hourlyRatePence?: number; amountPence?: number } = { name: text }
    if (amountKey) {
      const money = readMoney(pounds, pence)
      if (!money.ok) {
        setError(money.message)
        return
      }
      if (!allowZero && money.pence === 0) {
        setError('Enter a rate greater than £0.')
        return
      }
      body[amountKey] = money.pence
    }
    setPending('save')
    setError('')
    try {
      await api(`${path}/${id}`, { method: 'PATCH', body })
      setName(text)
      if (amountKey && body[amountKey] !== undefined) {
        const parts = splitPence(body[amountKey])
        setPounds(parts.pounds)
        setPence(parts.pence)
      }
      await onChanged()
    } catch (err) {
      if (!unauthorized(err)) setError(failure(err, 'Could not save this row'))
    } finally {
      setPending(null)
    }
  }

  async function onDelete() {
    if (busy) return
    setPending('delete')
    setError('')
    try {
      await api(`${path}/${id}`, { method: 'DELETE' })
      await onChanged()
    } catch (err) {
      if (!unauthorized(err)) setError(failure(err, 'Could not delete this row'))
    } finally {
      setPending(null)
    }
  }

  const labelName = name.trim() || savedName

  return (
    <li>
      <form
        className={amountKey ? 'directory-row money' : 'directory-row'}
        aria-label={savedName}
        noValidate
        onSubmit={(event) => void onSave(event)}
      >
        <div className="field">
          <label className="sr-only" htmlFor={nameId}>
            Name
          </label>
          <input
            id={nameId}
            name="name"
            type="text"
            autoComplete="off"
            disabled={busy}
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setError('')
            }}
          />
        </div>
        {amountKey && amountLabel ? (
          <div className="field">
            <AmountFields
              poundsId={`${nameId}-pounds`}
              penceId={`${nameId}-pence`}
              pounds={pounds}
              pence={pence}
              poundsLabel={`${amountLabel} pounds`}
              penceLabel={`${amountLabel} pence`}
              suffix={suffix}
              disabled={busy}
              onPounds={(value) => {
                setPounds(value)
                setError('')
              }}
              onPence={(value) => {
                setPence(value)
                setError('')
              }}
            />
          </div>
        ) : null}
        <div className="row-actions">
          <button className="quiet" type="submit" disabled={busy} aria-busy={pending === 'save' || undefined}>
            Save
          </button>
          <button
            className="quiet danger"
            type="button"
            disabled={busy}
            aria-busy={pending === 'delete' || undefined}
            aria-label={`Delete ${labelName}`}
            onClick={() => void onDelete()}
          >
            Delete
          </button>
        </div>
        <FormError message={error} />
      </form>
    </li>
  )
}

function RowList({ children, empty }: { children: ReactNode; empty: boolean }) {
  if (empty) return <p className="directory-empty">None saved yet.</p>
  return <ul className="directory-list">{children}</ul>
}

function GuaranteeForm({
  payRules,
  onChanged,
}: {
  payRules: PayRules
  onChanged: () => Promise<void>
}) {
  const weekday = splitPence(payRules.weekdayGuaranteePence)
  const weekend = splitPence(payRules.weekendGuaranteePence)
  const [weekdayPounds, setWeekdayPounds] = useState(weekday.pounds)
  const [weekdayPence, setWeekdayPence] = useState(weekday.pence)
  const [weekendPounds, setWeekendPounds] = useState(weekend.pounds)
  const [weekendPence, setWeekendPence] = useState(weekend.pence)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const weekdayMoney = readMoney(weekdayPounds, weekdayPence)
    if (!weekdayMoney.ok) {
      setError(weekdayMoney.message)
      return
    }
    const weekendMoney = readMoney(weekendPounds, weekendPence)
    if (!weekendMoney.ok) {
      setError(weekendMoney.message)
      return
    }
    setPending(true)
    setError('')
    try {
      const saved = await api<PayRules>('/pay-rules', {
        method: 'PATCH',
        body: {
          weekdayGuaranteePence: weekdayMoney.pence,
          weekendGuaranteePence: weekendMoney.pence,
        },
      })
      const nextWeekday = splitPence(saved.weekdayGuaranteePence)
      const nextWeekend = splitPence(saved.weekendGuaranteePence)
      setWeekdayPounds(nextWeekday.pounds)
      setWeekdayPence(nextWeekday.pence)
      setWeekendPounds(nextWeekend.pounds)
      setWeekendPence(nextWeekend.pence)
      await onChanged()
    } catch (err) {
      if (!unauthorized(err)) setError(failure(err, 'Could not save the guarantees'))
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="guarantee-form" noValidate onSubmit={(event) => void onSubmit(event)}>
      <div className="field">
        <span className="field-label">Weekday</span>
        <AmountFields
          poundsId="weekday-pounds"
          penceId="weekday-pence"
          pounds={weekdayPounds}
          pence={weekdayPence}
          poundsLabel="Weekday pounds"
          penceLabel="Weekday pence"
          disabled={pending}
          onPounds={(value) => {
            setWeekdayPounds(value)
            setError('')
          }}
          onPence={(value) => {
            setWeekdayPence(value)
            setError('')
          }}
        />
      </div>
      <div className="field">
        <span className="field-label">Weekend</span>
        <AmountFields
          poundsId="weekend-pounds"
          penceId="weekend-pence"
          pounds={weekendPounds}
          pence={weekendPence}
          poundsLabel="Weekend pounds"
          penceLabel="Weekend pence"
          disabled={pending}
          onPounds={(value) => {
            setWeekendPounds(value)
            setError('')
          }}
          onPence={(value) => {
            setWeekendPence(value)
            setError('')
          }}
        />
      </div>
      <button className="primary" type="submit" disabled={pending} aria-busy={pending || undefined}>
        Save
      </button>
      <FormError message={error} />
    </form>
  )
}

export function DirectoryPage() {
  const [directory, setDirectory] = useState<Directory | null>(null)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)

  async function refresh() {
    try {
      const next = await api<Directory>('/directory')
      setDirectory(next)
      setLoadError('')
    } catch (err) {
      if (unauthorized(err)) return
      setLoadError(failure(err, 'Could not reload the directory'))
    }
  }

  useEffect(() => {
    let gone = false
    api<Directory>('/directory')
      .then((next) => {
        if (!gone) setDirectory(next)
      })
      .catch((err: unknown) => {
        if (gone || unauthorized(err)) return
        setLoadError(failure(err, 'Could not load the directory'))
      })
      .finally(() => {
        if (!gone) setLoading(false)
      })
    return () => {
      gone = true
    }
  }, [])

  return (
    <section className="directory-page">
      <header className="directory-head">
        <h1>Workplaces, clients & pay rules</h1>
        <p className="lead">Set this once, and the daily log then takes a few seconds.</p>
      </header>
      {loadError ? <FormError message={loadError} /> : null}
      {loading || !directory ? (
        loadError ? null : (
          <p className="notice">Loading…</p>
        )
      ) : (
        <>
          <Section
            id="workplaces-heading"
            title="Workplaces"
            helper="You can pick one workplace per work day. An address is optional, and it is printed under the name on an invoice."
          >
            <AddWorkplaceForm onAdded={refresh} />
            <RowList empty={directory.workplaces.length === 0}>
              {directory.workplaces.map((row) => (
                <WorkplaceRow
                  key={`${row.id}-${row.name}-${row.addressLine1 ?? ''}-${row.addressLine2 ?? ''}-${row.city ?? ''}-${row.postcode ?? ''}`}
                  row={row}
                  onChanged={refresh}
                />
              ))}
            </RowList>
          </Section>

          <Section
            id="clients-heading"
            title="Clients"
            helper="You can pick several people in one day."
          >
            <AddNameForm path="/clients" onAdded={refresh} />
            <RowList empty={directory.clients.length === 0}>
              {directory.clients.map((row) => (
                <EditableRow
                  key={`${row.id}-${row.name}`}
                  id={row.id}
                  savedName={row.name}
                  path="/clients"
                  onChanged={refresh}
                />
              ))}
            </RowList>
          </Section>

          <Section
            id="treatment-types-heading"
            title="Treatment types"
            helper="The rate is pounds and pence per hour."
          >
            <AddAmountForm
              idPrefix="treatment"
              path="/treatment-types"
              amountKey="hourlyRatePence"
              amountLabel="Rate per hour"
              suffix="/ hour"
              allowZero={false}
              onAdded={refresh}
            />
            <RowList empty={directory.treatmentTypes.length === 0}>
              {directory.treatmentTypes.map((row) => (
                <EditableRow
                  key={`${row.id}-${row.name}-${row.hourlyRatePence}`}
                  id={row.id}
                  savedName={row.name}
                  path="/treatment-types"
                  amount={row.hourlyRatePence}
                  amountKey="hourlyRatePence"
                  amountLabel="Rate per hour"
                  suffix="/ hour"
                  allowZero={false}
                  onChanged={refresh}
                />
              ))}
            </RowList>
          </Section>

          <Section
            id="guarantees-heading"
            title="Guarantees"
            helper="This is used when the day's treatment total is below the floor. A date with no row yet still does not count as income."
          >
            <GuaranteeForm
              key={`${directory.payRules.weekdayGuaranteePence}-${directory.payRules.weekendGuaranteePence}`}
              payRules={directory.payRules}
              onChanged={refresh}
            />
          </Section>

          <Section
            id="extras-heading"
            title="Extras"
            helper="A fixed amount each time it is selected on a treatment row."
          >
            <AddAmountForm
              idPrefix="extra"
              path="/additional-fees"
              amountKey="amountPence"
              amountLabel="Amount"
              allowZero
              onAdded={refresh}
            />
            <RowList empty={directory.additionalFees.length === 0}>
              {directory.additionalFees.map((row) => (
                <EditableRow
                  key={`${row.id}-${row.name}-${row.amountPence}`}
                  id={row.id}
                  savedName={row.name}
                  path="/additional-fees"
                  amount={row.amountPence}
                  amountKey="amountPence"
                  amountLabel="Amount"
                  allowZero
                  onChanged={refresh}
                />
              ))}
            </RowList>
          </Section>
        </>
      )}
    </section>
  )
}

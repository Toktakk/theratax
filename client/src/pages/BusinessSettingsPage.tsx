import { useEffect, useState, type FormEvent } from 'react'
import { ApiError, api } from '../api.ts'
import { FormError } from '../FormError.tsx'
import { penceFromParts } from '../format.ts'

type Account = {
  email: string
  name: string
  businessName: string | null
  addressLine1: string | null
  addressLine2: string | null
  city: string | null
  postcode: string | null
  defaultHourlyRatePence: number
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

function readRate(
  pounds: string,
  pence: string,
): { ok: true; pence: number } | { ok: false } {
  const poundPart = parsePart(pounds)
  const pencePart = parsePart(pence)
  if (poundPart === null || pencePart === null || pencePart > 99) return { ok: false }
  return { ok: true, pence: penceFromParts(poundPart, pencePart) }
}

function digits(value: string, max: number): string {
  return value.replace(/\D/g, '').slice(0, max)
}

function text(value: string | null): string {
  return value ?? ''
}

export function BusinessSettingsPage() {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [addressLine1, setAddressLine1] = useState('')
  const [addressLine2, setAddressLine2] = useState('')
  const [city, setCity] = useState('')
  const [postcode, setPostcode] = useState('')
  const [pounds, setPounds] = useState('')
  const [pence, setPence] = useState('')
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [formError, setFormError] = useState('')
  const [savedNote, setSavedNote] = useState('')
  const [pending, setPending] = useState(false)

  function applyAccount(user: Account) {
    const parts = splitPence(user.defaultHourlyRatePence)
    setEmail(user.email)
    setName(user.name)
    setBusinessName(text(user.businessName))
    setAddressLine1(text(user.addressLine1))
    setAddressLine2(text(user.addressLine2))
    setCity(text(user.city))
    setPostcode(text(user.postcode))
    setPounds(parts.pounds)
    setPence(parts.pence)
  }

  useEffect(() => {
    let gone = false
    api<Account>('/users/me')
      .then((user) => {
        if (gone) return
        applyAccount(user)
        setReady(true)
      })
      .catch((err: unknown) => {
        if (gone || (err instanceof ApiError && err.status === 401)) return
        setLoadError(err instanceof ApiError ? err.message : 'Could not load your account')
      })
    return () => {
      gone = true
    }
  }, [])

  function clearStatus() {
    setFormError('')
    setSavedNote('')
  }

  const rate = readRate(pounds, pence)
  const canSave =
    ready &&
    !pending &&
    businessName.trim() !== '' &&
    addressLine1.trim() !== '' &&
    city.trim() !== '' &&
    postcode.trim() !== '' &&
    rate.ok &&
    rate.pence > 0

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave || !rate.ok) return

    setPending(true)
    setFormError('')
    setSavedNote('')
    try {
      const saved = await api<Account>('/users/me/business', {
        method: 'PATCH',
        body: {
          businessName: businessName.trim(),
          addressLine1: addressLine1.trim(),
          addressLine2: addressLine2.trim(),
          city: city.trim(),
          postcode: postcode.trim(),
          defaultHourlyRatePence: rate.pence,
        },
      })
      applyAccount(saved)
      setSavedNote('Saved.')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return
      setFormError(err instanceof ApiError ? err.message : 'Could not save business settings')
    } finally {
      setPending(false)
    }
  }

  if (!ready) {
    return (
      <section className="settings-page">
        <header className="settings-heading">
          <h1>Business settings</h1>
        </header>
        {loadError ? <FormError message={loadError} /> : <p className="notice">Loading…</p>}
      </section>
    )
  }

  return (
    <section className="settings-page">
      <header className="settings-heading">
        <h1>Business settings</h1>
      </header>

      <form className="panel settings-form" noValidate onSubmit={(event) => void onSave(event)}>
        <div className="field">
          <label htmlFor="account-name">Name</label>
          <input id="account-name" name="account-name" type="text" value={name} readOnly />
        </div>
        <div className="field">
          <label htmlFor="account-email">Email</label>
          <input id="account-email" name="account-email" type="email" value={email} readOnly />
        </div>
        <div className="field">
          <label htmlFor="business-name">Business name</label>
          <input
            id="business-name"
            name="business-name"
            type="text"
            autoComplete="organization"
            value={businessName}
            onChange={(event) => {
              setBusinessName(event.target.value)
              clearStatus()
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="address-line-1">Address line 1</label>
          <input
            id="address-line-1"
            name="address-line-1"
            type="text"
            autoComplete="address-line1"
            value={addressLine1}
            onChange={(event) => {
              setAddressLine1(event.target.value)
              clearStatus()
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="address-line-2">Address line 2</label>
          <input
            id="address-line-2"
            name="address-line-2"
            type="text"
            autoComplete="address-line2"
            value={addressLine2}
            onChange={(event) => {
              setAddressLine2(event.target.value)
              clearStatus()
            }}
          />
        </div>
        <div className="settings-split">
          <div className="field">
            <label htmlFor="city">City</label>
            <input
              id="city"
              name="city"
              type="text"
              autoComplete="address-level2"
              value={city}
              onChange={(event) => {
                setCity(event.target.value)
                clearStatus()
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="postcode">Postcode</label>
            <input
              id="postcode"
              name="postcode"
              type="text"
              autoComplete="postal-code"
              value={postcode}
              onChange={(event) => {
                setPostcode(event.target.value)
                clearStatus()
              }}
            />
          </div>
        </div>
        <div className="field">
          <span className="field-label" id="rate-label">
            Default hourly rate
          </span>
          <div className="amount-inputs" role="group" aria-labelledby="rate-label">
            <span className="pound" aria-hidden="true">
              £
            </span>
            <label className="sr-only" htmlFor="rate-pounds">
              Default hourly rate pounds
            </label>
            <input
              id="rate-pounds"
              name="rate-pounds"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              value={pounds}
              onChange={(event) => {
                setPounds(digits(event.target.value, 7))
                clearStatus()
              }}
            />
            <span className="dot" aria-hidden="true">
              .
            </span>
            <label className="sr-only" htmlFor="rate-pence">
              Default hourly rate pence
            </label>
            <input
              className="pence"
              id="rate-pence"
              name="rate-pence"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              value={pence}
              onChange={(event) => {
                setPence(digits(event.target.value, 2))
                clearStatus()
              }}
            />
          </div>
        </div>
        <button
          className="primary"
          type="submit"
          disabled={!canSave}
          aria-busy={pending || undefined}
        >
          Save
        </button>
        <FormError message={formError} />
        {savedNote ? (
          <p className="settings-saved" role="status">
            {savedNote}
          </p>
        ) : null}
      </form>

      <p className="helper">
        This name and address go on the invoice header. This rate is used when a treatment row does
        not pick a treatment type.
      </p>
    </section>
  )
}

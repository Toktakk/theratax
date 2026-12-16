import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ApiError, api } from '../api.ts'
import { FormError } from '../FormError.tsx'

type Named = {
  id: number
  name: string
}

type Directory = {
  workplaces: Named[]
  clients: Named[]
}

type WorkDayClient = {
  clientNumber: number
  id: number
  name: string
}

type WorkDay = {
  occurredOn: string
  workplace: Named | null
  clients: WorkDayClient[]
}

function londonTodayDisplay(): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(new Date())
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''
  return `${read('day')}/${read('month')}/${read('year')}`
}

function digitsToDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  const day = digits.slice(0, 2)
  const month = digits.slice(2, 4)
  const year = digits.slice(4, 8)
  if (digits.length <= 2) return day
  if (digits.length <= 4) return `${day}/${month}`
  return `${day}/${month}/${year}`
}

function displayFromApiDate(value: string | null): string | null {
  if (!value) return null
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value)
  if (!match) return null
  const day = Number(match[1])
  const month = Number(match[2])
  const year = Number(match[3])
  const probe = new Date(Date.UTC(year, month - 1, day))
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null
  }
  return `${match[1]}/${match[2]}/${match[3]}`
}

function toApiDate(display: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(display)
  if (!match) return null
  const day = Number(match[1])
  const month = Number(match[2])
  const year = Number(match[3])
  const probe = new Date(Date.UTC(year, month - 1, day))
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null
  }
  return `${match[1]}-${match[2]}-${match[3]}`
}

export function WorkSettingPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const queriedDate = displayFromApiDate(params.get('date'))
  const [dateText, setDateText] = useState(() => queriedDate ?? londonTodayDisplay())

  useEffect(() => {
    if (queriedDate) setDateText(queriedDate)
  }, [queriedDate])
  const [workplaces, setWorkplaces] = useState<Named[]>([])
  const [clients, setClients] = useState<Named[]>([])
  const [directoryState, setDirectoryState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [workplaceId, setWorkplaceId] = useState<number | null>(null)
  const [clientIds, setClientIds] = useState<number[]>([])
  const [dayLoading, setDayLoading] = useState(true)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  const apiDate = toApiDate(dateText)
  const needsDirectory =
    directoryState === 'ready' && workplaces.length === 0 && clients.length === 0
  const canSave =
    directoryState === 'ready' &&
    !needsDirectory &&
    apiDate !== null &&
    (workplaceId !== null || clientIds.length > 0) &&
    !dayLoading &&
    !pending

  useEffect(() => {
    let gone = false
    api<Directory>('/directory')
      .then((directory) => {
        if (gone) return
        setWorkplaces(directory.workplaces)
        setClients(directory.clients)
        setDirectoryState('ready')
      })
      .catch((err: unknown) => {
        if (gone || (err instanceof ApiError && err.status === 401)) return
        setDirectoryState('error')
        setError(err instanceof ApiError ? err.message : 'Could not load the directory')
      })
    return () => {
      gone = true
    }
  }, [])

  useEffect(() => {
    if (!apiDate) {
      setDayLoading(false)
      return
    }
    let gone = false
    setDayLoading(true)
    setWorkplaceId(null)
    setClientIds([])
    api<WorkDay>(`/work-days?date=${encodeURIComponent(apiDate)}`)
      .then((day) => {
        if (gone) return
        setWorkplaceId(day.workplace?.id ?? null)
        setClientIds(
          [...day.clients]
            .sort((a, b) => a.clientNumber - b.clientNumber)
            .map((client) => client.id),
        )
      })
      .catch((err: unknown) => {
        if (gone || (err instanceof ApiError && (err.status === 404 || err.status === 401))) {
          return
        }
        setError(err instanceof ApiError ? err.message : 'Could not load the work day')
      })
      .finally(() => {
        if (!gone) setDayLoading(false)
      })
    return () => {
      gone = true
    }
  }, [apiDate])

  function toggleClient(id: number) {
    setClientIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave || apiDate === null) return
    setPending(true)
    setError('')
    try {
      await api('/work-days', {
        method: 'PUT',
        body: {
          occurredOn: apiDate,
          clientIds,
          ...(workplaceId !== null ? { workplaceId } : {}),
        },
      })
      navigate(`/log?date=${encodeURIComponent(apiDate)}`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the work day')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="work-page">
      <header className="work-heading">
        <p className="gold-line">Step 1 of 2 · Daily setup</p>
        <h1>Where are you working today?</h1>
        <p className="lead">
          Pick a workplace, the clients for this day, or both. You set this once for the date.
        </p>
      </header>
      <form noValidate onSubmit={(event) => void onSubmit(event)}>
        <div className="field">
          <label htmlFor="work-date">Date</label>
          <input
            id="work-date"
            name="date"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            placeholder="DD/MM/YYYY"
            value={dateText}
            onChange={(event) => {
              setDateText(digitsToDisplay(event.target.value))
              if (directoryState !== 'error') setError('')
            }}
          />
        </div>
        <fieldset className="choice-list" disabled={dayLoading}>
          <legend>Workplace</legend>
          {directoryState === 'loading' ? (
            <p className="notice">Loading…</p>
          ) : workplaces.length === 0 ? (
            <p className="notice">No workplaces yet.</p>
          ) : (
            workplaces.map((place) => (
              <label
                key={place.id}
                className={workplaceId === place.id ? 'choice selected' : 'choice'}
                onClick={() => {
                  if (workplaceId === place.id) setWorkplaceId(null)
                }}
              >
                <input
                  type="radio"
                  name="workplaceId"
                  value={place.id}
                  checked={workplaceId === place.id}
                  onChange={() => setWorkplaceId(place.id)}
                />
                {place.name}
              </label>
            ))
          )}
        </fieldset>
        <fieldset className="choice-list" disabled={dayLoading}>
          <legend>Clients</legend>
          {directoryState === 'loading' ? (
            <p className="notice">Loading…</p>
          ) : clients.length === 0 ? (
            <p className="notice">No clients yet.</p>
          ) : (
            clients.map((client) => {
              const index = clientIds.indexOf(client.id)
              const selected = index >= 0
              return (
                <button
                  key={client.id}
                  type="button"
                  className={selected ? 'choice selected' : 'choice'}
                  aria-pressed={selected}
                  onClick={() => toggleClient(client.id)}
                >
                  <span className={selected ? 'client-number' : 'client-number idle'}>
                    {selected ? index + 1 : ''}
                  </span>
                  {client.name}
                </button>
              )
            })
          )}
        </fieldset>
        <p className="helper" id="day-helper">
          Choose a workplace, one or more clients, or both. Click a selected workplace again to
          clear it. Client order is the number you log.
        </p>
        <Link className="add-link" to="/directory">
          + Add workplace or client
        </Link>
        {needsDirectory ? (
          <p className="notice" id="need-directory">
            Add a workplace or a client on the <Link to="/directory">directory page</Link> before
            you continue.
          </p>
        ) : null}
        <FormError message={error} />
        <button
          className="primary"
          type="submit"
          disabled={!canSave}
          aria-busy={pending || undefined}
          aria-describedby={needsDirectory ? 'need-directory' : 'day-helper'}
        >
          Continue to Add transaction
        </button>
      </form>
    </section>
  )
}

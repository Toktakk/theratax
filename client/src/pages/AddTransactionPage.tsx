import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ApiError, api } from '../api.ts'
import { FormError } from '../FormError.tsx'
import { displayDate, formatPounds } from '../format.ts'

type Named = {
  id: number
  name: string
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

type TreatmentType = {
  id: number
  name: string
  hourlyRatePence: number
}

type AdditionalFee = {
  id: number
  name: string
  amountPence: number
}

type TreatmentLog = {
  id: number
  clientNumber: number
  client: Named
  treatmentType: TreatmentType | null
  additionalFee: AdditionalFee | null
  hours: number
  minutes: number
  amountPence: number
}

type DaySummary = {
  occurredOn: string
  weekend: boolean
  logs: TreatmentLog[]
  earnedPence: number
  guaranteePence: number
  receivedPence: number
  massageMinutes: number
}

type Account = {
  defaultHourlyRatePence: number
}

type ReadyDay = {
  day: WorkDay
  summary: DaySummary
  treatmentTypes: TreatmentType[]
  fees: AdditionalFee[]
  defaultHourlyRatePence: number
}

const MINUTE_CHOICES = [15, 30, 45] as const

function nextRunNumber(logs: TreatmentLog[]): number {
  return logs.reduce((max, log) => Math.max(max, log.clientNumber), 0) + 1
}

function londonTodayApi(): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(new Date())
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''
  return `${read('day')}-${read('month')}-${read('year')}`
}

function isCivilDate(value: string): boolean {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value)
  if (!match) return false
  const day = Number(match[1])
  const month = Number(match[2])
  const year = Number(match[3])
  const probe = new Date(Date.UTC(year, month - 1, day))
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  )
}

function parseWhole(value: string): number | null {
  if (!/^\d+$/.test(value)) return null
  const number = Number(value)
  if (!Number.isSafeInteger(number)) return null
  return number
}

function readDuration(
  hoursText: string,
  minutesText: string,
): { hours: number; minutes: number } | { error: string } {
  const hours = hoursText === '' ? 0 : parseWhole(hoursText)
  const minutes = minutesText === '' ? 0 : parseWhole(minutesText)
  if (hours === null) return { error: 'Enter hours.' }
  if (minutes === null || minutes > 59) return { error: 'Minutes are from 0 to 59.' }
  if (hours === 0 && minutes === 0) return { error: 'The time is still empty.' }
  return { hours, minutes }
}

function formatDuration(hours: number, minutes: number): string {
  const parts: string[] = []
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0) parts.push(`${minutes}m`)
  return parts.join(' ')
}

function formatMassage(totalMinutes: number): string {
  const safe = Number.isFinite(totalMinutes) ? Math.max(0, Math.trunc(totalMinutes)) : 0
  const hours = Math.trunc(safe / 60)
  const minutes = safe % 60
  return `${hours}h ${minutes}m`
}

function logDetail(log: TreatmentLog): string {
  const parts: string[] = []
  if (log.treatmentType) parts.push(log.treatmentType.name)
  if (log.additionalFee) parts.push(log.additionalFee.name)
  const duration = formatDuration(log.hours, log.minutes)
  if (duration) parts.push(duration)
  return parts.join(' · ')
}

function failureMessage(reason: unknown, fallback: string): string {
  return reason instanceof ApiError ? reason.message : fallback
}

function isUnauthorized(reason: unknown): boolean {
  return reason instanceof ApiError && reason.status === 401
}

export function AddTransactionPage() {
  const [params] = useSearchParams()
  const queryDate = params.get('date')
  const date = queryDate && isCivilDate(queryDate) ? queryDate : londonTodayApi()
  const settingHref = `/work-setting?date=${encodeURIComponent(date)}`
  const clientRef = useRef<HTMLInputElement>(null)
  const hoursRef = useRef<HTMLInputElement>(null)

  const [ready, setReady] = useState<ReadyDay | null>(null)
  const [missing, setMissing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [clientNumberText, setClientNumberText] = useState('')
  const [pickedClientId, setPickedClientId] = useState<number | null>(null)
  const [hoursText, setHoursText] = useState('')
  const [minutesText, setMinutesText] = useState('')
  const [treatmentTypeId, setTreatmentTypeId] = useState('')
  const [additionalFeeId, setAdditionalFeeId] = useState('')
  const [formError, setFormError] = useState('')
  const [pending, setPending] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editHoursText, setEditHoursText] = useState('')
  const [editMinutesText, setEditMinutesText] = useState('')
  const [editError, setEditError] = useState('')
  const [editPending, setEditPending] = useState(false)

  useEffect(() => {
    let gone = false
    setLoading(true)
    setLoadError('')
    setMissing(false)
    setReady(null)
    setFormError('')
    setClientNumberText('')
    setPickedClientId(null)
    setHoursText('')
    setMinutesText('')
    setTreatmentTypeId('')
    setAdditionalFeeId('')
    setEditingId(null)
    setEditHoursText('')
    setEditMinutesText('')
    setEditError('')
    setEditPending(false)

    const dayPath = `/work-days?date=${encodeURIComponent(date)}`
    const summaryPath = `/work-days/${encodeURIComponent(date)}/summary`

    Promise.allSettled([
      api<WorkDay>(dayPath),
      api<DaySummary>(summaryPath),
      api<TreatmentType[]>('/treatment-types'),
      api<AdditionalFee[]>('/additional-fees'),
      api<Account>('/users/me'),
    ]).then(([dayResult, summaryResult, typesResult, feesResult, meResult]) => {
      if (gone) return
      const reasons = [dayResult, summaryResult, typesResult, feesResult, meResult]
        .filter((result) => result.status === 'rejected')
        .map((result) => result.reason)
      if (reasons.some(isUnauthorized)) return

      if (dayResult.status === 'rejected') {
        const error = dayResult.reason
        if (error instanceof ApiError && error.status === 404) {
          setMissing(true)
          return
        }
        setLoadError(failureMessage(error, 'Could not load this work day'))
        return
      }

      if (summaryResult.status === 'rejected') {
        setLoadError(failureMessage(summaryResult.reason, 'Could not load this day'))
        return
      }
      if (typesResult.status === 'rejected') {
        setLoadError(failureMessage(typesResult.reason, 'Could not load treatment types'))
        return
      }
      if (feesResult.status === 'rejected') {
        setLoadError(failureMessage(feesResult.reason, 'Could not load extras'))
        return
      }
      if (meResult.status === 'rejected') {
        setLoadError(failureMessage(meResult.reason, 'Could not load the default rate'))
        return
      }

      setReady({
        day: dayResult.value,
        summary: summaryResult.value,
        treatmentTypes: typesResult.value,
        fees: feesResult.value,
        defaultHourlyRatePence: meResult.value.defaultHourlyRatePence,
      })
    }).finally(() => {
      if (!gone) setLoading(false)
    })

    return () => {
      gone = true
    }
  }, [date])

  useEffect(() => {
    if (loading || !ready?.day.workplace) return
    hoursRef.current?.focus()
  }, [loading, date, ready])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ready || pending) return
    const autoClient = ready.day.workplace !== null
    const duration = readDuration(hoursText, minutesText)
    const clientNumber = autoClient ? null : parseWhole(clientNumberText)
    if (!autoClient && clientNumber === null) {
      setFormError('Enter a client number.')
      return
    }
    if ('error' in duration) {
      setFormError(duration.error)
      return
    }
    const { hours, minutes } = duration

    const body: {
      clientNumber?: number
      clientId?: number
      hours: number
      minutes: number
      treatmentTypeId?: number
      additionalFeeId?: number
    } = { hours, minutes }
    if (clientNumber !== null) body.clientNumber = clientNumber
    if (autoClient && pickedClientId !== null) body.clientId = pickedClientId
    if (treatmentTypeId !== '') body.treatmentTypeId = Number(treatmentTypeId)
    if (additionalFeeId !== '') body.additionalFeeId = Number(additionalFeeId)

    setPending(true)
    setFormError('')
    try {
      await api(`/work-days/${encodeURIComponent(date)}/logs`, { method: 'POST', body })
      const summary = await api<DaySummary>(`/work-days/${encodeURIComponent(date)}/summary`)
      setReady((current) => (current ? { ...current, summary } : current))
      setClientNumberText('')
      setPickedClientId(null)
      setHoursText('')
      setMinutesText('')
      setTreatmentTypeId('')
      setAdditionalFeeId('')
      if (autoClient) hoursRef.current?.focus()
      else clientRef.current?.focus()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not save this client')
    } finally {
      setPending(false)
    }
  }

  function startEdit(log: TreatmentLog) {
    setEditingId(log.id)
    setEditHoursText(log.hours === 0 ? '' : String(log.hours))
    setEditMinutesText(String(log.minutes))
    setEditError('')
  }

  function cancelEdit() {
    setEditingId(null)
    setEditHoursText('')
    setEditMinutesText('')
    setEditError('')
  }

  async function onSaveEdit(event: FormEvent<HTMLFormElement>, logId: number) {
    event.preventDefault()
    if (!ready || editPending) return
    const duration = readDuration(editHoursText, editMinutesText)
    if ('error' in duration) {
      setEditError(duration.error)
      return
    }
    setEditPending(true)
    setEditError('')
    try {
      await api(`/work-days/${encodeURIComponent(date)}/logs/${logId}`, {
        method: 'PATCH',
        body: duration,
      })
      const summary = await api<DaySummary>(`/work-days/${encodeURIComponent(date)}/summary`)
      setReady((current) => (current ? { ...current, summary } : current))
      cancelEdit()
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : 'Could not update this time')
    } finally {
      setEditPending(false)
    }
  }

  const clients = ready
    ? [...ready.day.clients].sort((a, b) => a.clientNumber - b.clientNumber)
    : []
  const logs = ready
    ? [...ready.summary.logs].sort((a, b) => a.clientNumber - b.clientNumber)
    : []
  const autoClient = ready?.day.workplace != null
  const nextNumber = nextRunNumber(logs)
  const loggedClientIds = new Set(logs.map((log) => log.client.id))
  const pickedClient = clients.find((client) => client.id === pickedClientId) ?? null
  const saveBlocked = !autoClient && clients.length === 0

  return (
    <section className="log-page">
      <header className="log-heading">
        <p className="gold-line">Quick daily log</p>
        <h1>Add one client at a time</h1>
        {ready ? (
          <>
            <p className="log-meta">
              <span>{displayDate(ready.day.occurredOn)}</span>
              {ready.day.workplace ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{ready.day.workplace.name}</span>
                </>
              ) : null}
            </p>
            <Link className="text-link" to={settingHref}>
              Edit work setting
            </Link>
          </>
        ) : null}
      </header>

      {loading ? <p className="notice">Loading…</p> : null}
      {!loading && loadError ? <FormError message={loadError} /> : null}

      {!loading && missing ? (
        <div className="missing-day">
          <p className="log-meta">{displayDate(date)}</p>
          <Link className="primary" to={settingHref}>
            Set the work day
          </Link>
        </div>
      ) : null}

      {!loading && ready ? (
        <div className="log-layout">
          <form className="log-card" noValidate onSubmit={(event) => void onSubmit(event)}>
            <div className="field">
              {autoClient ? (
                <>
                  <label id="log-client-label">Client</label>
                  <button
                    type="button"
                    className={pickedClient ? 'auto-client' : 'auto-client selected'}
                    aria-pressed={pickedClient === null}
                    aria-labelledby="log-client-label"
                    onClick={() => {
                      setPickedClientId(null)
                      setFormError('')
                    }}
                  >
                    <span className="client-number">{nextNumber}</span>
                    {pickedClient ? pickedClient.name : `Client ${nextNumber}`}
                  </button>
                  {clients.length > 0 ? (
                    <ul className="client-picks" aria-label="Clients on this work day">
                      {clients.map((client) => {
                        const logged = loggedClientIds.has(client.id)
                        const selected = pickedClientId === client.id
                        return (
                          <li key={client.id}>
                            <button
                              type="button"
                              className={selected ? 'selected' : undefined}
                              aria-pressed={selected}
                              disabled={logged}
                              onClick={() => {
                                setPickedClientId(selected ? null : client.id)
                                setFormError('')
                              }}
                            >
                              {client.name}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  ) : null}
                </>
              ) : (
                <>
                  <label htmlFor="log-client">Client number</label>
                  <input
                    ref={clientRef}
                    id="log-client"
                    name="clientNumber"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    spellCheck={false}
                    value={clientNumberText}
                    onChange={(event) => {
                      setClientNumberText(event.target.value.replace(/\D/g, '').slice(0, 4))
                      setFormError('')
                    }}
                  />
                  {clients.length > 0 ? (
                    <ul className="client-picks" aria-label="Clients on this work day">
                      {clients.map((client) => {
                        const selected = clientNumberText === String(client.clientNumber)
                        return (
                          <li key={client.id}>
                            <button
                              type="button"
                              className={selected ? 'selected' : undefined}
                              aria-pressed={selected}
                              onClick={() => {
                                setClientNumberText(String(client.clientNumber))
                                setFormError('')
                              }}
                            >
                              <span className="client-number">{client.clientNumber}</span>
                              {client.name}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  ) : null}
                </>
              )}
            </div>

            <div className="time-grid">
              <div className="field">
                <label htmlFor="log-hours">Hours</label>
                <input
                  ref={hoursRef}
                  id="log-hours"
                  name="hours"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  spellCheck={false}
                  value={hoursText}
                  onChange={(event) => {
                    setHoursText(event.target.value.replace(/\D/g, '').slice(0, 4))
                    setFormError('')
                  }}
                />
              </div>
              <div className="field">
                <label htmlFor="log-minutes">Minutes</label>
                <div className="minute-row">
                  {MINUTE_CHOICES.map((choice) => {
                    const selected = minutesText === String(choice)
                    return (
                      <button
                        key={choice}
                        type="button"
                        className={selected ? 'minute selected' : 'minute'}
                        aria-pressed={selected}
                        onClick={() => {
                          setMinutesText(String(choice))
                          setFormError('')
                        }}
                      >
                        {choice}
                      </button>
                    )
                  })}
                  <input
                    id="log-minutes"
                    name="minutes"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    spellCheck={false}
                    value={minutesText}
                    onChange={(event) => {
                      setMinutesText(event.target.value.replace(/\D/g, '').slice(0, 2))
                      setFormError('')
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="field">
              <label htmlFor="log-treatment">Treatment type</label>
              <select
                id="log-treatment"
                name="treatmentTypeId"
                value={treatmentTypeId}
                onChange={(event) => {
                  setTreatmentTypeId(event.target.value)
                  setFormError('')
                }}
              >
                <option value="">Default hourly rate</option>
                {ready.treatmentTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="log-extra">Extra</label>
              <select
                id="log-extra"
                name="additionalFeeId"
                value={additionalFeeId}
                onChange={(event) => {
                  setAdditionalFeeId(event.target.value)
                  setFormError('')
                }}
              >
                <option value="">None</option>
                {ready.fees.map((fee) => (
                  <option key={fee.id} value={fee.id}>
                    {fee.name} · {formatPounds(fee.amountPence)}
                  </option>
                ))}
              </select>
            </div>

            <p className="helper">
              {autoClient
                ? clients.length > 0
                  ? 'The next number is ready. Choose a name, or leave it and save. '
                  : 'The client number is assigned for you. Enter the time and save. '
                : null}
              Leave Hours empty for a visit under one hour. Leaving the treatment type empty uses
              the default hourly rate of {formatPounds(ready.defaultHourlyRatePence)}.
            </p>
            {!autoClient && clients.length === 0 ? (
              <p className="notice">
                This day has no clients yet. Add them in the work setting before you log a
                treatment.
              </p>
            ) : null}
            <FormError message={formError} />
            <button
              className="primary"
              type="submit"
              disabled={pending || saveBlocked}
              aria-busy={pending || undefined}
            >
              Save client
            </button>
          </form>

          <div className="log-side">
            <section className="log-card" aria-labelledby="saved-heading">
              <h2 id="saved-heading">Saved today</h2>
              {logs.length === 0 ? (
                <p className="notice">No clients saved yet.</p>
              ) : (
                <ul className="saved-list">
                  {logs.map((log) => {
                    const editing = editingId === log.id
                    return (
                      <li key={log.id} className={editing ? 'saved-row editing' : 'saved-row'}>
                        <span className="client-number">{log.clientNumber}</span>
                        <div>
                          <p className="saved-name">{log.client.name}</p>
                          <p className="saved-detail">{logDetail(log)}</p>
                        </div>
                        <div className="saved-side">
                          <p className="saved-amount">{formatPounds(log.amountPence)}</p>
                          {editing ? null : (
                            <button
                              className="quiet"
                              type="button"
                              onClick={() => startEdit(log)}
                            >
                              Edit time
                            </button>
                          )}
                        </div>
                        {editing ? (
                          <form
                            className="saved-edit"
                            noValidate
                            onSubmit={(event) => void onSaveEdit(event, log.id)}
                          >
                            <div className="time-grid">
                              <div className="field">
                                <label htmlFor={`saved-hours-${log.id}`}>Hours</label>
                                <input
                                  id={`saved-hours-${log.id}`}
                                  name="hours"
                                  type="text"
                                  inputMode="numeric"
                                  autoComplete="off"
                                  spellCheck={false}
                                  value={editHoursText}
                                  onChange={(event) => {
                                    setEditHoursText(
                                      event.target.value.replace(/\D/g, '').slice(0, 4),
                                    )
                                    setEditError('')
                                  }}
                                />
                              </div>
                              <div className="field">
                                <label htmlFor={`saved-minutes-${log.id}`}>Minutes</label>
                                <div className="minute-row">
                                  {MINUTE_CHOICES.map((choice) => {
                                    const selected = editMinutesText === String(choice)
                                    return (
                                      <button
                                        key={choice}
                                        type="button"
                                        className={selected ? 'minute selected' : 'minute'}
                                        aria-pressed={selected}
                                        onClick={() => {
                                          setEditMinutesText(String(choice))
                                          setEditError('')
                                        }}
                                      >
                                        {choice}
                                      </button>
                                    )
                                  })}
                                  <input
                                    id={`saved-minutes-${log.id}`}
                                    name="minutes"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="off"
                                    spellCheck={false}
                                    value={editMinutesText}
                                    onChange={(event) => {
                                      setEditMinutesText(
                                        event.target.value.replace(/\D/g, '').slice(0, 2),
                                      )
                                      setEditError('')
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                            <FormError message={editError} />
                            <div className="row-actions">
                              <button
                                className="quiet"
                                type="submit"
                                disabled={editPending}
                                aria-busy={editPending || undefined}
                              >
                                Save time
                              </button>
                              <button
                                className="quiet"
                                type="button"
                                disabled={editPending}
                                onClick={cancelEdit}
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            <section className="log-card" aria-label="Day totals">
              <dl className="totals">
                <div className="time">
                  <dt>Massage time</dt>
                  <dd>{formatMassage(ready.summary.massageMinutes)}</dd>
                </div>
                <div className="receive">
                  <dt>You receive</dt>
                  <dd>{formatPounds(ready.summary.receivedPence)}</dd>
                </div>
                <div>
                  <dt>From treatments</dt>
                  <dd>{formatPounds(ready.summary.earnedPence)}</dd>
                </div>
                <div>
                  <dt>{ready.summary.weekend ? 'Weekend guarantee' : 'Weekday guarantee'}</dt>
                  <dd>{formatPounds(ready.summary.guaranteePence)}</dd>
                </div>
              </dl>
              {logs.length === 0 ? (
                <p className="pay-note">Save your first client to see today's pay.</p>
              ) : null}
            </section>
          </div>
        </div>
      ) : null}
    </section>
  )
}

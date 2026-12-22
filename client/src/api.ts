import { readToken } from './session.ts'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000'

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type ApiOptions = {
  method?: string
  body?: unknown
  form?: FormData
  auth?: boolean
}

let onUnauthorized: (() => void) | null = null

export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler
}

function readMessage(data: unknown): string {
  if (typeof data === 'string' && data.length > 0) return data
  if (data && typeof data === 'object' && 'message' in data) {
    const message = data.message
    if (Array.isArray(message)) return message.map((part) => String(part)).join(' ')
    if (typeof message === 'string') return message
  }
  return 'Request failed'
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const headers = new Headers()
  let payload: BodyInit | undefined
  if (options.form) {
    payload = options.form
  } else if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
    payload = JSON.stringify(options.body)
  }

  const token = options.auth === false ? null : readToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: payload,
  })

  if (response.status === 401 && token) onUnauthorized?.()

  if (response.status === 204) return undefined as T

  const text = await response.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text) as unknown
    } catch {
      data = text
    }
  }

  if (!response.ok) throw new ApiError(readMessage(data), response.status)
  return data as T
}

/** Authenticated file body, such as an invoice PDF. Errors still use the JSON message. */
export async function apiBlob(path: string): Promise<Blob> {
  const headers = new Headers()
  const token = readToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${API_BASE}${path}`, { headers })
  if (response.status === 401 && token) onUnauthorized?.()

  if (!response.ok) {
    const text = await response.text()
    let data: unknown = null
    if (text) {
      try {
        data = JSON.parse(text) as unknown
      } catch {
        data = text
      }
    }
    throw new ApiError(readMessage(data), response.status)
  }

  return response.blob()
}

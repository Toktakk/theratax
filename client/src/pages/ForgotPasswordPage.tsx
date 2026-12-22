import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ApiError, api } from '../api.ts'
import { FormError } from '../FormError.tsx'
import { AuthFrame } from './AuthFrame.tsx'

type ForgotResponse = {
  message: string
}

export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [email, setEmail] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function sendEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      const result = await api<ForgotResponse>('/auth/forgot-password', {
        method: 'POST',
        body: { email },
        auth: false,
      })
      setNote(result.message)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not start the reset')
    } finally {
      setPending(false)
    }
  }

  async function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') ?? '')
    setError('')
    setPending(true)
    try {
      await api('/auth/reset-password', {
        method: 'POST',
        body: { token, password },
        auth: false,
      })
      navigate('/', { state: { notice: 'Your password was changed.' } })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reset the password')
      setPending(false)
    }
  }

  return (
    <AuthFrame>
      <div className="card stack">
        <h2>Reset your password</h2>
        {token ? (
          <form onSubmit={(event) => void resetPassword(event)}>
            <p className="notice">Choose a new password for this account.</p>
            <label>
              New password
              <input name="password" type="password" autoComplete="new-password" required />
            </label>
            <FormError message={error} />
            <button className="primary" type="submit" disabled={pending}>
              Set new password
            </button>
          </form>
        ) : (
          <form onSubmit={(event) => void sendEmail(event)}>
            <label>
              Email
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <FormError message={error} />
            <button className="primary" type="submit" disabled={pending}>
              Send reset link
            </button>
            {note ? <p className="notice">{note}</p> : null}
          </form>
        )}
        <p className="form-links">
          <Link className="accent" to="/">
            Back to sign in
          </Link>
        </p>
      </div>
    </AuthFrame>
  )
}

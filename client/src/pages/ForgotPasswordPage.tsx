import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ApiError, api } from '../api.ts'
import { AuthFrame } from './AuthFrame.tsx'

type ForgotResponse = {
  message: string
  resetToken?: string
}

export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [resetToken, setResetToken] = useState('')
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
      if (result.resetToken) {
        setResetToken(result.resetToken)
        setNote('This machine does not send email.')
      } else {
        setResetToken('')
        setNote(result.message)
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not start the reset')
    } finally {
      setPending(false)
    }
  }

  async function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const token = String(form.get('token') ?? '')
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
          <button className="primary" type="submit" disabled={pending}>
            Send reset token
          </button>
        </form>
        {note ? <p className="notice">{note}</p> : null}
        {resetToken ? <p className="token">{resetToken}</p> : null}
        <form onSubmit={(event) => void resetPassword(event)}>
          <label>
            Reset token
            <input
              name="token"
              type="text"
              required
              value={resetToken}
              onChange={(event) => setResetToken(event.target.value)}
            />
          </label>
          <label>
            New password
            <input name="password" type="password" autoComplete="new-password" required />
          </label>
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <button className="primary" type="submit" disabled={pending}>
            Set new password
          </button>
        </form>
        <p className="form-links">
          <Link className="accent" to="/">
            Back to sign in
          </Link>
        </p>
      </div>
    </AuthFrame>
  )
}

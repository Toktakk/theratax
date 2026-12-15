import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ApiError, api } from '../api.ts'
import { saveSession } from '../session.ts'
import { AuthFrame } from './AuthFrame.tsx'

type SessionResponse = {
  accessToken: string
}

export function SignInPage({ onSignedIn }: { onSignedIn: () => void }) {
  const navigate = useNavigate()
  const location = useLocation()
  const notice =
    location.state &&
    typeof location.state === 'object' &&
    'notice' in location.state &&
    typeof location.state.notice === 'string'
      ? location.state.notice
      : ''
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '')
    const password = String(form.get('password') ?? '')
    const rememberMe = form.get('rememberMe') === 'on'
    setError('')
    setPending(true)
    try {
      const result = await api<SessionResponse>('/auth/login', {
        method: 'POST',
        body: { email, password, rememberMe },
        auth: false,
      })
      saveSession(result.accessToken, rememberMe)
      onSignedIn()
      navigate('/work-setting')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign in')
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthFrame>
      <form className="card" onSubmit={(event) => void onSubmit(event)}>
        <h2>Sign in</h2>
        {notice ? <p className="notice">{notice}</p> : null}
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <label className="remember">
          <input name="rememberMe" type="checkbox" />
          Remember me
        </label>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button className="primary" type="submit" disabled={pending}>
          Sign in
        </button>
        <p className="form-links">
          <Link className="accent" to="/forgot-password">
            Forgot password?
          </Link>
          <Link className="accent" to="/register">
            Create an account
          </Link>
        </p>
      </form>
    </AuthFrame>
  )
}

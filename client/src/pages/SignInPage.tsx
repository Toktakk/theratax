import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ApiError, api } from '../api.ts'
import { FormError } from '../FormError.tsx'
import { saveSession } from '../session.ts'
import { AuthFrame } from './AuthFrame.tsx'

type SessionResponse = {
  accessToken: string
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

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
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    const rememberMe = form.get('rememberMe') === 'on'
    const nextEmailError = EMAIL.test(email) ? '' : 'Enter a valid email.'
    const nextPasswordError = password.length > 0 ? '' : 'Enter your password.'
    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    setError('')
    if (nextEmailError || nextPasswordError) return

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
      <form className="card" noValidate onSubmit={(event) => void onSubmit(event)}>
        <header className="auth-intro">
          <h2>Log in</h2>
        </header>
        {notice ? (
          <p className="notice" role="status">
            {notice}
          </p>
        ) : null}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? 'email-error' : undefined}
            onChange={() => {
              if (emailError) setEmailError('')
            }}
          />
          {emailError ? (
            <p id="email-error" className="field-error">
              {emailError}
            </p>
          ) : null}
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={passwordError ? true : undefined}
            aria-describedby={passwordError ? 'password-error' : undefined}
            onChange={() => {
              if (passwordError) setPasswordError('')
            }}
          />
          {passwordError ? (
            <p id="password-error" className="field-error">
              {passwordError}
            </p>
          ) : null}
        </div>
        <div className="form-row">
          <label className="remember" htmlFor="rememberMe">
            <input
              id="rememberMe"
              name="rememberMe"
              type="checkbox"
              aria-describedby="remember-note"
            />
            Remember me
          </label>
          <Link className="accent" to="/forgot-password">
            Forgot password?
          </Link>
          <p id="remember-note" className="remember-note">
            Stays signed in on this browser
          </p>
        </div>
        <FormError message={error} />
        <button className="primary" type="submit" disabled={pending}>
          {pending ? 'Signing in…' : 'Log in'}
        </button>
        <p className="form-links">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </form>
    </AuthFrame>
  )
}

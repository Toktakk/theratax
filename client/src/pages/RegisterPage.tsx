import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ApiError, api } from '../api.ts'
import { FormError } from '../FormError.tsx'
import { saveSession } from '../session.ts'
import { AuthFrame } from './AuthFrame.tsx'

type SessionResponse = {
  accessToken: string
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function RegisterPage({ onSignedIn }: { onSignedIn: () => void }) {
  const navigate = useNavigate()
  const [nameError, setNameError] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    const nextNameError = name.length > 0 ? '' : 'Enter your name.'
    const nextEmailError = EMAIL.test(email) ? '' : 'Enter a valid email.'
    const nextPasswordError =
      password.length >= 8 ? '' : 'Use at least 8 characters.'
    setNameError(nextNameError)
    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    setError('')
    if (nextNameError || nextEmailError || nextPasswordError) return

    setPending(true)
    try {
      const result = await api<SessionResponse>('/auth/register', {
        method: 'POST',
        body: { name, email, password },
        auth: false,
      })
      saveSession(result.accessToken, true)
      onSignedIn()
      navigate('/settings')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the account')
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthFrame>
      <form className="card" noValidate onSubmit={(event) => void onSubmit(event)}>
        <header className="auth-intro">
          <h2>Create your account</h2>
        </header>
        <div className="field">
          <label htmlFor="name">Name</label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            aria-invalid={nameError ? true : undefined}
            aria-describedby={nameError ? 'name-error' : undefined}
            onChange={() => {
              if (nameError) setNameError('')
            }}
          />
          {nameError ? (
            <p id="name-error" className="field-error">
              {nameError}
            </p>
          ) : null}
        </div>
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
            autoComplete="new-password"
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
        <FormError message={error} />
        <button className="primary" type="submit" disabled={pending}>
          {pending ? 'Creating account…' : 'Create account'}
        </button>
        <p className="form-links">
          Already have an account? <Link to="/">Sign in</Link>
        </p>
      </form>
    </AuthFrame>
  )
}

import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ApiError, api } from '../api.ts'
import { saveSession } from '../session.ts'
import { AuthFrame } from './AuthFrame.tsx'

type SessionResponse = {
  accessToken: string
}

export function RegisterPage({ onSignedIn }: { onSignedIn: () => void }) {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const email = String(form.get('email') ?? '')
    const password = String(form.get('password') ?? '')
    setError('')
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
      <form className="card" onSubmit={(event) => void onSubmit(event)}>
        <h2>Create your account</h2>
        <label>
          Name
          <input name="name" type="text" autoComplete="name" required />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="new-password" required />
        </label>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button className="primary" type="submit" disabled={pending}>
          Create account
        </button>
        <p className="form-links">
          <Link className="accent" to="/">
            Sign in
          </Link>
        </p>
      </form>
    </AuthFrame>
  )
}

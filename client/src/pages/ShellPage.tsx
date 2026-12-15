import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { ApiError, api } from '../api.ts'

type Account = {
  name: string
  email: string
}

export function ShellPage({ title }: { title: string }) {
  const { pathname } = useLocation()
  const [account, setAccount] = useState<Account | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (pathname !== '/settings') return
    let gone = false
    api<Account>('/users/me')
      .then((user) => {
        if (!gone) setAccount({ name: user.name, email: user.email })
      })
      .catch((err: unknown) => {
        if (gone || (err instanceof ApiError && err.status === 401)) return
        setError(err instanceof ApiError ? err.message : 'Could not load your account')
      })
    return () => {
      gone = true
    }
  }, [pathname])

  const shown = pathname === '/settings' ? account : null
  const shownError = pathname === '/settings' ? error : ''

  return (
    <div className="stage">
      <div className="card stage-card">
        <h1>{title}</h1>
        {shown ? (
          <dl className="account">
            <div>
              <dt>Name</dt>
              <dd>{shown.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{shown.email}</dd>
            </div>
          </dl>
        ) : null}
        {shownError ? (
          <p className="form-error" role="alert">
            {shownError}
          </p>
        ) : null}
      </div>
    </div>
  )
}

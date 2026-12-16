import type { ReactNode } from 'react'

export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <section className="auth-brand">
        <div className="logo-lockup">
          <img src="/logo-mark-on-primary.svg?v=4" alt="" width="36" height="36" />
          <h1>TheraTax</h1>
        </div>
        <h2>More time for your clients.</h2>
        <p className="brand-copy">
          Income, expenses, invoices, and a tax estimate for a self-employed
          massage therapist.
        </p>
      </section>
      <section className="auth-form">{children}</section>
    </div>
  )
}

import type { ReactNode } from 'react'

export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <section className="auth-brand">
        <h1>TheraTax</h1>
        <p className="tagline">CALM BOOKS. CLEAR MIND.</p>
        <p className="brand-line">More time for your clients. Less time on your books.</p>
      </section>
      <section className="auth-form">{children}</section>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router'
import { api, setUnauthorizedHandler } from './api.ts'
import { AddTransactionPage } from './pages/AddTransactionPage.tsx'
import { BusinessSettingsPage } from './pages/BusinessSettingsPage.tsx'
import { DashboardPage } from './pages/DashboardPage.tsx'
import { DirectoryPage } from './pages/DirectoryPage.tsx'
import { ExpensesPage } from './pages/ExpensesPage.tsx'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.tsx'
import { IncomePage } from './pages/IncomePage.tsx'
import { InvoicesPage } from './pages/InvoicesPage.tsx'
import { RegisterPage } from './pages/RegisterPage.tsx'
import { SignInPage } from './pages/SignInPage.tsx'
import { TaxSummaryPage } from './pages/TaxSummaryPage.tsx'
import { WorkSettingPage } from './pages/WorkSettingPage.tsx'
import { clearSession, readToken } from './session.ts'

const menu = [
  { to: '/work-setting', label: 'Work setting' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/log', label: 'Add transaction' },
  { to: '/income', label: 'Income' },
  { to: '/expenses', label: 'Expenses' },
  { to: '/invoices', label: 'Invoices' },
  { to: '/tax', label: 'Tax summary' },
  { to: '/directory', label: 'Workplaces & clients' },
  { to: '/settings', label: 'Business settings' },
] as const

function AppShell({ onSessionEnd }: { onSessionEnd: () => void }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [name, setName] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    let gone = false
    api<{ name: string }>('/users/me')
      .then((user) => {
        if (!gone) setName(user.name)
      })
      .catch(() => {
        // A 401 clears the session through the api helper.
      })
    return () => {
      gone = true
    }
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  async function signOut() {
    try {
      await api('/auth/logout', { method: 'POST' })
    } catch {
      // Leave the app even if the session is already gone.
    }
    clearSession()
    onSessionEnd()
    navigate('/')
  }

  return (
    <div className="shell">
      <aside className={menuOpen ? 'sidebar open' : 'sidebar'}>
        <div className="brand">
          <img src="/logo-mark.svg?v=13" alt="" width="36" height="36" />
          <div>
            <strong>TheraTax</strong>
            <span>CALM BOOKS. CLEAR MIND.</span>
          </div>
        </div>
        <button
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="main-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>
        <nav id="main-menu" aria-label="Main">
          {menu.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <footer className="sidebar-foot">
          <p className="user-name">{name}</p>
          <button type="button" className="sign-out" onClick={() => void signOut()}>
            Sign out
          </button>
        </footer>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}

function Protected({
  token,
  onSessionEnd,
}: {
  token: string | null
  onSessionEnd: () => void
}) {
  if (!token) return <Navigate to="/" replace />
  return <AppShell onSessionEnd={onSessionEnd} />
}

export default function App() {
  const [token, setToken] = useState<string | null>(() => readToken())

  function refreshSession() {
    setToken(readToken())
  }

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
      setToken(null)
    })
  }, [])

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            token ? (
              <Navigate to="/work-setting" replace />
            ) : (
              <SignInPage onSignedIn={refreshSession} />
            )
          }
        />
        <Route
          path="/register"
          element={
            token ? (
              <Navigate to="/settings" replace />
            ) : (
              <RegisterPage onSignedIn={refreshSession} />
            )
          }
        />
        <Route
          path="/forgot-password"
          element={token ? <Navigate to="/work-setting" replace /> : <ForgotPasswordPage />}
        />
        <Route element={<Protected token={token} onSessionEnd={refreshSession} />}>
          {menu.map((item) => (
            <Route
              key={item.to}
              path={item.to}
              element={
              item.to === '/work-setting' ? (
                <WorkSettingPage />
              ) : item.to === '/dashboard' ? (
                <DashboardPage />
              ) : item.to === '/log' ? (
                <AddTransactionPage />
              ) : item.to === '/income' ? (
                <IncomePage />
              ) : item.to === '/expenses' ? (
                <ExpensesPage />
              ) : item.to === '/invoices' ? (
                <InvoicesPage />
              ) : item.to === '/tax' ? (
                <TaxSummaryPage />
              ) : item.to === '/directory' ? (
                <DirectoryPage />
              ) : (
                <BusinessSettingsPage />
              )
            }
            />
          ))}
        </Route>
        <Route path="*" element={<Navigate to={token ? '/work-setting' : '/'} replace />} />
      </Routes>
    </BrowserRouter>
  )
}

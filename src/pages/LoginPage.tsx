import './auth/login.css'
import { useRef, useState } from 'react'
import { Redirect, useSearch } from 'wouter'
import { StatusBanner } from '../components/ui/StatusBanner.tsx'
import { useAuth } from '../context/authContextValue.ts'
import { useI18n } from '../context/i18nContextValue.ts'
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts'
import { CookiesModal } from './auth/CookiesModal.tsx'
import { LoginFormPanel } from './auth/LoginFormPanel.tsx'
import { PasswordRecoveryPanel } from './auth/PasswordRecoveryPanel.tsx'

export function LoginPage() {
  useDocumentTitle('Sign in')
  const { status, login, healthStatus, healthError, refreshHealth } = useAuth()
  const { strings } = useI18n()
  const search = useSearch()
  const cookiesTriggerRef = useRef<HTMLButtonElement | null>(null)
  const [mode, setMode] = useState<'login' | 'recovery'>('login')
  const [cookiesOpen, setCookiesOpen] = useState(false)

  const params = new URLSearchParams(search)
  const rawRedirect = params.get('redirect') || '/'
  const safeRedirect = /^\/(?![/\\])/.test(rawRedirect) ? rawRedirect : '/'

  if (status === 'authenticated') {
    return <Redirect to={safeRedirect} replace />
  }

  return (
    <div className="login-layout">
      <section className="login-panel" aria-label="NotThatGoodWeb sign in">
        <div className="sf-stack" style={{ gap: 'var(--space-5)' }}>
          <header className="login-topbar">
            <img
              src="/assets/ntgw-logo.svg"
              alt="NTGW Not That Good Web"
              width={154}
              height={40}
            />
          </header>

          {healthStatus === 'error' ? (
            <StatusBanner
              variant="error"
              title="API connection interrupted"
              message={healthError ?? undefined}
              actionLabel="Retry API"
              onAction={() => void refreshHealth()}
            />
          ) : null}

          <main id="main-content" tabIndex={-1} className="sf-stack">
            {mode === 'login' ? (
              <LoginFormPanel
                labels={strings.auth}
                onSubmitCredentials={login}
                onSwitchToRecovery={() => setMode('recovery')}
              />
            ) : (
              <PasswordRecoveryPanel onBackToLogin={() => setMode('login')} />
            )}
          </main>
        </div>

        <footer className="login-footer">
          <button
            ref={cookiesTriggerRef}
            type="button"
            className="sf-btn sf-btn--ghost"
            onClick={() => setCookiesOpen(true)}
          >
            {strings.auth.cookiesNotice}
          </button>
        </footer>
      </section>

      <aside className="login-stage-pane" aria-label="NotThatGoodWeb editorial showcase">
        <div className="gram-login-gallery">
          <article className="gram-hero-main">
            <img
              src="/assets/photos/hero-bookstore.jpg"
              alt="Interior bookshelves lined with books at a bookstore"
              width={1280}
              height={853}
              fetchPriority="high"
            />
            <div className="gram-photo-scrim">
              <h2 className="sf-heading-display">NotThatGoodWeb</h2>
              <p>
                Sign in with a registered account to open course gradebooks, profile settings, and
                role-scoped analytics reports.
              </p>
            </div>
          </article>

          <div className="gram-login-subgrid">
            <article className="gram-side-tile">
              <img
                src="/assets/photos/hero-reading.jpg"
                alt="University library reading hall with study desks"
                width={1280}
                height={853}
              />
              <div className="gram-photo-scrim">
                <h3 className="sf-heading-section" style={{ fontSize: 'var(--text-lg)' }}>
                  Course Gradebooks
                </h3>
                <p>Weighted score breakdowns across enrolled academic courses.</p>
              </div>
            </article>

            <article className="gram-side-tile">
              <img
                src="/assets/photos/course-security.jpg"
                alt="Server room hardware rack corridor"
                width={1280}
                height={853}
              />
              <div className="gram-photo-scrim">
                <h3 className="sf-heading-section" style={{ fontSize: 'var(--text-lg)' }}>
                  Account &amp; Catalog Access
                </h3>
                <p>Authenticated sessions, user properties, and instructor catalog views.</p>
              </div>
            </article>
          </div>
        </div>
      </aside>

      <CookiesModal
        open={cookiesOpen}
        titleFallback={strings.auth.cookiesNotice}
        onClose={() => {
          setCookiesOpen(false)
          cookiesTriggerRef.current?.focus()
        }}
      />
    </div>
  )
}

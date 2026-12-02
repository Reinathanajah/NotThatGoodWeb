import type { ReactNode } from 'react'
import { Redirect, useSearch } from 'wouter'
import { useAuth } from '../../context/authContextValue.ts'
import { StatusBanner } from '../ui/StatusBanner.tsx'

interface ProtectedRouteProps {
  children: ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { status, sessionError, retrySession } = useAuth()
  const search = useSearch()

  if (status === 'checking') {
    return (
      <main id="main-content" tabIndex={-1} className="sf-container" style={{ paddingBlock: '3rem' }}>
        <StatusBanner
          variant="loading"
          title="Verifying session"
          message="Checking your active NotThatGoodWeb session status."
          skeletonLines={3}
        />
      </main>
    )
  }

  if (status === 'unavailable') {
    return (
      <main id="main-content" tabIndex={-1} className="sf-container" style={{ paddingBlock: '3rem' }}>
        <StatusBanner
          variant="error"
          title="Temporary connection issue"
          message={sessionError ?? 'Unable to verify session right now. Your sign-in has been preserved.'}
          actionLabel="Retry session check"
          onAction={retrySession}
        />
      </main>
    )
  }

  if (status === 'guest') {
    const cleanSearch = search.replace(/^\?/, '')
    const currentPath = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}`
    const target = `/login?redirect=${encodeURIComponent(currentPath)}`
    return <Redirect to={target} replace />
  }

  return <>{children}</>
}

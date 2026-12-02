import type { ReactNode } from 'react'
import { Navbar } from './Navbar.tsx'

interface AppShellProps {
  children: ReactNode
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="sf-container sf-stack"
        style={{ flex: 1, paddingBlock: 'var(--space-5)' }}
      >
        {children}
      </main>
    </div>
  )
}

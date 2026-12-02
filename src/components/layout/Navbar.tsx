import './navbar.css'
import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'wouter'
import { useAuth } from '../../context/authContextValue.ts'

export function Navbar() {
  const { user, logout } = useAuth()
  const [location, setLocation] = useLocation()
  const [searchTerm, setSearchTerm] = useState('')

  const navItems = [
    { href: '/', label: 'Home', match: location === '/' || location === '/my' },
    {
      href: '/grades',
      label: 'Grades',
      match: location.startsWith('/grades') || location.includes('/grades'),
    },
    {
      href: '/reports/analytics/student-progress',
      label: 'Analytics',
      match: location.startsWith('/reports/'),
    },
    {
      href: '/user/profile',
      label: 'Profile',
      match: location.startsWith('/user/profile'),
    },
  ]

  const handleSearchSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const trimmed = searchTerm.trim()
    setLocation(trimmed ? `/grades?q=${encodeURIComponent(trimmed)}` : '/grades')
  }

  return (
    <header className="sf-nav-header">
      <div className="sf-container sf-nav-inner">
        <Link href="/" className="sf-nav-brand" aria-label="Not That Good Web home">
          <img
            src="/assets/ntgw-logo.svg"
            alt="NTGW Not That Good Web"
            width={138}
            height={36}
          />
        </Link>

        <form
          className="ntgw-header-search"
          role="search"
          aria-label="Filter enrolled course gradebooks"
          onSubmit={handleSearchSubmit}
        >
          <label htmlFor="ntgw-nav-search" className="sr-only">
            Search enrolled courses
          </label>
          <input
            id="ntgw-nav-search"
            type="search"
            placeholder="Search courses..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button type="submit" className="sf-btn sf-btn--primary">
            Search
          </button>
        </form>

        <nav className="sf-nav-links-minimal" aria-label="Primary navigation">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="sf-nav-link"
              aria-current={item.match ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            className="ntgw-signout-link"
            onClick={() => void logout()}
            title={user ? `Sign out ${user.username}` : 'Sign out'}
          >
            Sign out
          </button>
        </nav>
      </div>
    </header>
  )
}

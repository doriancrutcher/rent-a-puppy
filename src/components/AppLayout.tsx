import { Link, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { usePackSummary } from '../context/PackSummaryContext'

type AppLayoutProps = {
  children: ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  const location = useLocation()
  const onShop = location.pathname === '/'
  const { packDays } = usePackSummary()

  return (
    <div className="shop">
      <header className="shop-header">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden>
            🐕
          </span>
          <div>
            <span className="brand-name">Rent a Pup</span>
            <span className="brand-tagline">Play-day pals · book by the day</span>
          </div>
        </Link>
        <nav className="header-actions" aria-label="Site">
          {onShop && packDays > 0 ? (
            <span className="pack-pill">
              Pack · {packDays} {packDays === 1 ? 'day' : 'days'} booked
            </span>
          ) : null}
          <Link
            to="/profile"
            className={
              location.pathname === '/profile'
                ? 'nav-link active'
                : 'nav-link'
            }
          >
            Profile
          </Link>
        </nav>
      </header>
      <main>{children}</main>
      <footer className="shop-footer">
        <p>Rent a Pup · Demo day-rental UI · Instrumented with Sentry</p>
      </footer>
    </div>
  )
}

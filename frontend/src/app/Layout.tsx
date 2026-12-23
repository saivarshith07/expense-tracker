import { useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { useOnline } from '../state/useOnline.ts'
import { Icon, type IconName } from '../ui/Icon.tsx'

const LINKS: { to: string; icon: IconName; label: string; className?: string }[] = [
  { to: '/', icon: 'month', label: 'Month' },
  { to: '/year', icon: 'year', label: 'Year' },
  { to: '/add', icon: 'plus', label: 'Add', className: 'add' },
  { to: '/categories', icon: 'tag', label: 'Categories' },
  { to: '/settings', icon: 'settings', label: 'Settings' },
]

export function Layout() {
  const online = useOnline()
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)

  // Start each page at the top, and let screen readers know it changed.
  useEffect(() => {
    window.scrollTo(0, 0)
    if (!main.current?.contains(document.activeElement)) main.current?.focus()
  }, [pathname])

  return (
    <div className="shell">
      <nav className="tabs" aria-label="Main">
        {LINKS.map(({ to, icon, label, className }) => (
          <NavLink key={to} to={to} end={to === '/'} className={className ?? ''}><Icon name={icon} />{label}</NavLink>
        ))}
      </nav>
      <main ref={main} tabIndex={-1}>
        {!online && <p className="offline" role="status">You’re offline. You can look around, but nothing can be saved until you’re back online.</p>}
        <Outlet />
      </main>
    </div>
  )
}

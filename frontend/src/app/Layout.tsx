import { useCallback, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import type { Session } from '../data/store.ts'
import { useOnline } from '../state/useOnline.ts'
import { useSubmit } from '../state/useSubmit.ts'
import { Icon, type IconName } from '../ui/Icon.tsx'
import { ErrorNote } from '../ui/Message.tsx'
import { BackLink } from './BackLink.tsx'
import { UndoBar } from './UndoBar.tsx'

type Item = { to: string; icon: IconName; label: string }
type Section = { title?: string; items: Item[] }

const sections = (admin: boolean): Section[] => [
  { items: [{ to: '/', icon: 'plus', label: 'Add expense' }, { to: '/insights', icon: 'insights', label: 'Insights' }, { to: '/search', icon: 'search', label: 'Search' }] },
  { title: 'Reports', items: [{ to: '/month', icon: 'month', label: 'By month' }, { to: '/year', icon: 'year', label: 'By year' }] },
  {
    title: 'Manage',
    items: [
      { to: '/categories', icon: 'tag', label: 'Categories' },
      ...(admin ? [{ to: '/friends', icon: 'friends', label: 'Friends' } satisfies Item] : []),
      { to: '/settings', icon: 'settings', label: 'Settings' },
    ],
  },
]

/** The menu is a drawer on a phone and always in view on a wide screen. */
export function Layout({ admin, session }: { admin: boolean; session: Session }) {
  const online = useOnline()
  const { submit, pending, error } = useSubmit()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const main = useRef<HTMLElement>(null)
  const menu = useRef<HTMLElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)

  const close = useCallback(() => setMenuOpen(false), [])

  // Start each page at the top, and let screen readers know it changed.
  useEffect(() => {
    window.scrollTo(0, 0)
    // Without preventScroll the browser lines the page up under the sticky bar.
    if (!main.current?.contains(document.activeElement)) main.current?.focus({ preventScroll: true })
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    menu.current?.querySelector('a')?.focus()
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    // A wide screen always shows the menu, so the drawer must not stay "open" there.
    const wide = window.matchMedia?.('(min-width: 900px)')
    document.addEventListener('keydown', onKey)
    wide?.addEventListener('change', close)
    return () => {
      document.removeEventListener('keydown', onKey)
      wide?.removeEventListener('change', close)
      // Runs once the page behind is usable again, which is when the button can take the focus.
      menuButton.current?.focus()
    }
  }, [menuOpen, close])

  return (
    <div className={menuOpen ? 'shell menu-open' : 'shell'}>
      <header className="topbar" inert={menuOpen}>
        <button ref={menuButton} type="button" className="icon-button" aria-label="Open menu"
          aria-expanded={menuOpen} aria-controls="menu" onClick={() => setMenuOpen(true)}>
          <Icon name="menu" />
        </button>
        <span className="brand grow">Expenses</span>
        {/* Always in reach, because the lists it searches sit below the form on a phone. */}
        <NavLink to="/search" className="icon-button" aria-label="Search expenses"><Icon name="search" /></NavLink>
      </header>
      <div className="backdrop" onClick={close} />
      <nav id="menu" ref={menu} className="menu" aria-label="Main">
        <div className="menu-head">
          <span className="brand">Expenses</span>
          <button type="button" className="icon-button close" aria-label="Close menu" onClick={close}><Icon name="close" /></button>
        </div>
        {sections(admin).map(({ title, items }) => (
          <div key={title ?? 'first'} className="menu-section">
            {title && <p className="menu-title">{title}</p>}
            {items.map(({ to, icon, label }) => (
              <NavLink key={to} to={to} end={to === '/'} onClick={close}><Icon name={icon} />{label}</NavLink>
            ))}
          </div>
        ))}
        <div className="menu-foot">
          <ErrorNote>{error}</ErrorNote>
          <button type="button" disabled={pending} onClick={() => submit(session.logOut)}><Icon name="logout" />Log out</button>
        </div>
      </nav>
      <main ref={main} tabIndex={-1} inert={menuOpen}>
        {!online && <p className="offline" role="status">You’re offline. You can look around, but nothing can be saved until you’re back online.</p>}
        <BackLink />
        <Outlet />
      </main>
      <UndoBar />
    </div>
  )
}

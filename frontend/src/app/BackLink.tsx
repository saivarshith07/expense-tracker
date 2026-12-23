import { Link, useLocation, useNavigate } from 'react-router'
import { isMonth, isValidPeriod, periodLabel } from '../domain/dates.ts'
import { Icon } from '../ui/Icon.tsx'

type Target = { to: string; label: string }
const HOME: Target = { to: '/', label: 'Add expense' }

/** The page one level up, so going back doesn't depend on how the person got here. */
export function parentOf(pathname: string): Target | null {
  const [, section, , period] = pathname.split('/')
  if (!section) return null
  if (section === 'friends') return { to: '/settings', label: 'Settings' }
  if (section === 'group' && isValidPeriod(period))
    return { to: `/${isMonth(period) ? 'month' : 'year'}/${period}`, label: periodLabel(period) }
  return HOME
}

export function BackLink() {
  const { pathname, key } = useLocation()
  const navigate = useNavigate()
  // An expense is opened from several lists, so it returns to the one it came from.
  // "default" means the page was opened directly, with nothing to return to.
  if (pathname.startsWith('/expense/') && key !== 'default')
    return <button type="button" className="back" onClick={() => navigate(-1)}><Icon name="left" />Back</button>
  const parent = parentOf(pathname)
  if (!parent) return null
  return (
    <Link className={parent === HOME ? 'back to-home' : 'back'} to={parent.to} aria-label={`Back to ${parent.label}`}>
      <Icon name="left" />{parent.label}
    </Link>
  )
}

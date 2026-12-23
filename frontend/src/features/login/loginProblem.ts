import type { LoginProblem } from './LoginScreen.tsx'

/**
 * After a refused login, Supabase puts the reason in the address. Reads it and
 * tidies the address, before the router can mistake it for a page.
 */
export function takeLoginProblem(url: URL, replaceUrl: (url: string) => void): LoginProblem {
  const params = [url.searchParams, new URLSearchParams(url.hash.replace(/^#\/?/, ''))]
  const details = params.find((p) => p.has('error') || p.has('error_description'))
  if (!details) return null
  replaceUrl(url.pathname)
  return details.get('error_description')?.includes('not_invited') ? 'not-invited' : 'failed'
}

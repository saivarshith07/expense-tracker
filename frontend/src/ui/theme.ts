export type Theme = 'system' | 'light' | 'dark'

const KEY = 'expenses.theme'

/** The look chosen on this device. "system" follows the device's own light or dark setting. */
export function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === 'light' || saved === 'dark' ? saved : 'system'
  } catch {
    return 'system' // Storage can be switched off, for example in private browsing.
  }
}

/** The colours in tokens.css follow this attribute. */
export function applyTheme(theme: Theme): void {
  if (theme === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = theme
}

export function saveTheme(theme: Theme): void {
  applyTheme(theme)
  try {
    if (theme === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, theme)
  } catch {
    // Still applied for this visit; it just won't be remembered.
  }
}

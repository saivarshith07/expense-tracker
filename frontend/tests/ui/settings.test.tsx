import { readFileSync } from 'node:fs'
import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { readTheme } from '../../src/ui/theme.ts'
import { openApp } from './helpers.tsx'

const look = () => document.documentElement.dataset.theme
const choice = (name: string) => within(screen.getByRole('group', { name: 'Appearance' })).getByRole('button', { name })

afterEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

describe('appearance', () => {
  it('follows the device until a look is chosen, then remembers the choice', async () => {
    const { user, open } = await openApp({ path: '/settings' })
    open()
    await screen.findByRole('heading', { name: 'Settings' })
    expect(choice('Same as device')).toHaveAttribute('aria-pressed', 'true')
    expect(look()).toBeUndefined()

    await user.click(choice('Dark'))
    expect(look()).toBe('dark')
    expect(choice('Dark')).toHaveAttribute('aria-pressed', 'true')
    expect(readTheme()).toBe('dark')

    await user.click(choice('Light'))
    expect(look()).toBe('light')
    expect(readTheme()).toBe('light')
  })

  it('goes back to following the device', async () => {
    localStorage.setItem('expenses.theme', 'dark')
    const { user, open } = await openApp({ path: '/settings' })
    open()
    await screen.findByRole('heading', { name: 'Settings' })
    expect(choice('Dark')).toHaveAttribute('aria-pressed', 'true')
    await user.click(choice('Same as device'))
    expect(look()).toBeUndefined()
    expect(localStorage.getItem('expenses.theme')).toBeNull()
  })

  it('ignores a saved value it does not know', () => {
    localStorage.setItem('expenses.theme', 'purple')
    expect(readTheme()).toBe('system')
  })

  it('has the same dark colours for a dark device and for a person who chose dark', () => {
    // A plain path, because the test page's own URL type isn't one Node can read files with.
    const css = readFileSync('src/styles/tokens.css', 'utf8')
    const list = (selector: string) => {
      const from = css.indexOf('{', css.indexOf(selector)) + 1
      return css.slice(from, css.indexOf('}', from)).replace(/\s+/g, ' ').trim()
    }
    expect(list(":root[data-theme='dark'] {")).toBe(list(":root:not([data-theme='light'])"))
    expect(list(":root[data-theme='dark'] {")).toContain('--page:')
  })
})

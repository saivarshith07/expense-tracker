import { render, screen, within } from '@testing-library/react'
import { vi } from 'vitest'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { App } from '../../src/app/App.tsx'
import { createDemoStore, emptyDemo, type DemoState } from '../../src/data/demoStore.ts'
import { todayISO } from '../../src/domain/dates.ts'
import type { Session, Store } from '../../src/data/store.ts'

export const TODAY = todayISO()

/** The whole app on the in-memory store. */
export async function openApp(options: { path?: string; started?: boolean; admin?: boolean; invited?: boolean } = {}) {
  const { path = '/', started = true, admin = true, invited = true } = options
  const state: DemoState = emptyDemo()
  Object.assign(state.account, { admin, invited })
  const store: Store = createDemoStore(state)
  if (started) await store.startAccount('USD')
  const session: Session = {
    watch: (callback) => { callback('me'); return () => {} }, sendCode: async () => {}, logIn: async () => {}, logOut: vi.fn(async () => {}),
  }
  location.hash = `#${path}`
  const user = userEvent.setup()
  const category = (name: string) => state.ledger.categories.find((c) => c.name === name)!
  const spend = (name: string, cents: number, more = {}) => store.addExpense({
    id: crypto.randomUUID(), categoryId: category(name).id, cents, date: TODAY, name: null, description: null, ...more,
  })
  const open = () => render(<App backend={{ store, session }} />)
  return { state, store, session, user, spend, open, category }
}

/** The list a dropdown has opened. */
export const sheet = () => within(screen.getByRole('dialog'))

/** Opens one of the form's dropdowns and taps a choice. */
export async function pick(user: UserEvent, field: string, choice: string) {
  await user.click(screen.getByLabelText(field))
  await user.click(sheet().getByRole('button', { name: choice }))
}

export const button = (name: string | RegExp) => screen.getByRole('button', { name })

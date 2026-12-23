import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StoreError } from '../../src/data/errors.ts'
import { button, openApp, TODAY } from './helpers.tsx'

const chip = (name: string) => screen.getAllByRole('button', { name })[0]!

describe('first visit', () => {
  it('goes from currency to a first saved expense', async () => {
    const { user, state, open } = await openApp({ started: false })
    open()
    await user.selectOptions(await screen.findByLabelText('Currency'), 'USD')
    await user.click(button('Continue'))
    await user.type(await screen.findByLabelText('Amount'), '12.50')
    await user.click(chip('Groceries'))
    await user.click(button('Save expense'))
    expect(await screen.findByText(/Saved \$12\.50 for Groceries/)).toBeVisible()
    expect(state.ledger.expenses).toEqual([expect.objectContaining({ cents: 1250, date: TODAY })])
    expect(screen.getByLabelText('Amount')).toHaveValue('')
  })
  it('turns away someone who is not invited', async () => {
    const { open } = await openApp({ invited: false })
    open()
    expect(await screen.findByText(/invite-only/)).toBeVisible()
  })
})

describe('adding', () => {
  it('explains what is missing and saves nothing', async () => {
    const { user, state, open } = await openApp({ path: '/add' })
    open()
    await user.click(await screen.findByRole('button', { name: 'Save expense' }))
    expect(screen.getByText(/amount above zero/)).toBeVisible()
    expect(screen.getByText('Choose a category.')).toBeVisible()
    expect(state.ledger.expenses).toEqual([])
  })

  it('keeps what was typed when saving fails, then retries as the same expense', async () => {
    const { user, state, store, open } = await openApp({ path: '/add' })
    const real = store.addExpense
    // The save reaches the server, but the reply is lost.
    store.addExpense = vi.fn(async (e) => { await real(e); throw new StoreError('offline') })
    open()
    await user.type(await screen.findByLabelText('Amount'), '99')
    await user.type(screen.getByLabelText(/Description/), 'Oil change')
    await user.click(chip('Bike servicing'))
    await user.click(button('Save expense'))
    expect(await screen.findByRole('alert')).toHaveTextContent(/offline/)
    expect(screen.getByLabelText('Amount')).toHaveValue('99')
    expect(screen.getByLabelText(/Description/)).toHaveValue('Oil change')
    store.addExpense = real
    await user.click(button('Save expense'))
    await waitFor(() => expect(screen.getByLabelText('Amount')).toHaveValue(''))
    expect(state.ledger.expenses).toHaveLength(1)
  })

  it('saves once when tapped twice', async () => {
    const { user, store, open } = await openApp({ path: '/add' })
    const real = store.addExpense
    const add = vi.fn(async (e: Parameters<typeof real>[0]) => { await new Promise((r) => setTimeout(r, 20)); return real(e) })
    store.addExpense = add
    open()
    await user.type(await screen.findByLabelText('Amount'), '5')
    await user.click(chip('Shoes'))
    await user.dblClick(button('Save expense'))
    await screen.findByText(/^Saved/)
    expect(add).toHaveBeenCalledTimes(1)
  })

  it('creates a category in place, selects it, and offers no way to create a group', async () => {
    const { user, state, open } = await openApp({ path: '/add' })
    open()
    await user.type(await screen.findByLabelText('Amount'), '20')
    await user.click(button('+ New category'))
    expect(screen.queryByRole('button', { name: /group/i })).toBeNull()
    await user.selectOptions(screen.getByLabelText('Group'), 'Lifestyle')
    await user.type(screen.getByLabelText('Category name'), 'Books{Enter}')
    expect(await screen.findByRole('button', { name: 'Books' })).toHaveAttribute('aria-pressed', 'true')
    expect(state.ledger.expenses).toEqual([])
    expect(screen.getByLabelText('Amount')).toHaveValue('20')
  })
})

describe('editing', () => {
  it('changes and deletes an expense, asking first', async () => {
    const { user, state, spend, open } = await openApp()
    const { id } = await spend('Shoes', 6500, { name: 'Running shoes' })
    location.hash = `#/expense/${id}`
    open()
    const amount = await screen.findByLabelText('Amount')
    await user.clear(amount)
    await user.type(amount, '70')
    await user.click(button('Save expense'))
    expect(await screen.findByText('Total spent')).toBeVisible()
    expect(state.ledger.expenses[0]!.cents).toBe(7000)

    await user.click(screen.getByRole('link', { name: /Occasional/ }))
    await user.click(await screen.findByRole('link', { name: /Running shoes/ }))
    await user.click(button('Delete expense'))
    expect(state.ledger.expenses).toHaveLength(1)
    await user.click(button('Delete'))
    await waitFor(() => expect(state.ledger.expenses).toEqual([]))
  })
})

describe('reports', () => {
  it('shows totals, the regular total, and each purchase in a group', async () => {
    const { user, spend, open } = await openApp()
    await spend('Groceries', 10000)
    await spend('Shoes', 6500, { name: 'Running shoes', description: 'Old pair worn out' })
    await spend('Bike servicing', 3500)
    open()
    expect(await screen.findByText('$200')).toBeVisible()
    expect(screen.getByText('Without Occasional').parentElement).toHaveTextContent('$100')
    await user.click(screen.getByRole('link', { name: /Occasional/ }))
    expect(await screen.findByText('2 purchases')).toBeVisible()
    const purchases = screen.getByRole('list', { name: 'Purchases' })
    expect(within(purchases).getByRole('link', { name: /Running shoes/ })).toHaveTextContent(/Shoes · Old pair worn out/)
    await user.click(button(/^Bike servicing/))
    expect(within(purchases).getAllByRole('link')).toHaveLength(1)
  })

  it('lists the latest purchases of the month, newest first and at most five', async () => {
    const { spend, open } = await openApp()
    const month = TODAY.slice(0, 8)
    for (const name of ['a', 'b', 'c', 'd', 'e', 'f'])
      await spend('Groceries', 100, { name, date: `${month}01`, id: `id-${name}` })
    open()
    const rows = within(await screen.findByRole('list', { name: 'Purchases' })).getAllByRole('link')
    expect(rows).toHaveLength(5)
    expect(rows[0]).toHaveAttribute('href', expect.stringContaining('id-a'))
  })

  it('shows changes made on another device when the app comes back into view', async () => {
    const { spend, open } = await openApp()
    open()
    expect(await screen.findByText(/^Nothing in/)).toBeVisible()
    await spend('Groceries', 4200)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(await screen.findByText('Total spent')).toBeVisible()
  })
})

import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StoreError } from '../../src/data/errors.ts'
import { button, openApp, pick, sheet, TODAY } from './helpers.tsx'

const choose = (user: Parameters<typeof pick>[0], category: string) => pick(user, 'Category', category)
const total = () => screen.getByRole('link', { name: /so far/ })
const groupPill = (name: string) => within(screen.getByRole('group', { name: 'Group' })).getByRole('button', { name })
const thisMonth = () => within(screen.getByRole('region', { name: 'This month' }))

describe('first visit', () => {
  it('goes from currency to a first saved expense', async () => {
    const { user, state, open } = await openApp({ started: false })
    open()
    await user.selectOptions(await screen.findByLabelText('Currency'), 'USD')
    await user.click(button('Continue'))
    await user.type(await screen.findByLabelText('Amount'), '12.50')
    await choose(user, 'Groceries')
    await user.click(button('Add expense'))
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

describe('home', () => {
  it('puts a new expense at the top of this month and adds it to the total', async () => {
    const { user, spend, open } = await openApp()
    await spend('Groceries', 10000, { name: 'Weekly shop' })
    open()
    await waitFor(() => expect(total()).toHaveTextContent('$100'))
    await user.type(screen.getByLabelText(/^Name/), 'Running shoes')
    await user.type(screen.getByLabelText('Amount'), '65')
    await choose(user, 'Shoes')
    await user.click(button('Add expense'))
    await waitFor(() => expect(total()).toHaveTextContent('$165'))
    expect(thisMonth().getAllByRole('link').map((row) => row.textContent)).toEqual([
      expect.stringContaining('Running shoes'), expect.stringContaining('Weekly shop'),
    ])
    expect(thisMonth().getByRole('heading', { name: 'Today' }).parentElement).toHaveTextContent('$165')
  })

  it('deletes an expense from its row at once and can bring it back', async () => {
    const { user, state, spend, open } = await openApp()
    await spend('Groceries', 10000, { name: 'Weekly shop' })
    await spend('Shoes', 6500)
    open()
    await user.click(await screen.findByRole('button', { name: 'Delete Weekly shop' }))
    await waitFor(() => expect(total()).toHaveTextContent('$65'))
    expect(thisMonth().getAllByRole('link').map((row) => row.textContent)).toEqual([expect.stringContaining('Shoes')])
    expect(state.ledger.expenses).toHaveLength(1)
    expect(screen.getByText('Deleted Weekly shop, $100')).toBeVisible()
    await user.click(button('Undo'))
    await waitFor(() => expect(total()).toHaveTextContent('$165'))
    expect(state.ledger.expenses).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'Weekly shop', cents: 10000 })]))
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('keeps the row and says why when deleting fails', async () => {
    const { user, state, store, spend, open } = await openApp()
    await spend('Shoes', 6500)
    store.deleteExpense = vi.fn(async () => { throw new StoreError('offline') })
    open()
    await user.click(await screen.findByRole('button', { name: 'Delete Shoes' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/offline/)
    expect(thisMonth().getAllByRole('link')).toHaveLength(1)
    expect(state.ledger.expenses).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('keeps offering Undo when bringing an expense back fails', async () => {
    const { user, state, store, spend, open } = await openApp()
    await spend('Shoes', 6500)
    open()
    await user.click(await screen.findByRole('button', { name: 'Delete Shoes' }))
    const real = store.addExpense
    store.addExpense = vi.fn(async () => { throw new StoreError('offline') })
    await user.click(await screen.findByRole('button', { name: 'Undo' }))
    expect(await screen.findByText(/^Couldn’t bring it back/)).toBeVisible()
    expect(state.ledger.expenses).toEqual([])
    store.addExpense = real
    await user.click(button('Undo'))
    await waitFor(() => expect(state.ledger.expenses).toHaveLength(1))
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('suggests names used before', async () => {
    const { spend, open } = await openApp()
    await spend('Restaurants', 500, { name: 'Dinner' })
    open()
    const name = await screen.findByLabelText(/^Name/)
    const suggestions = document.getElementById(name.getAttribute('list')!)!
    expect([...suggestions.querySelectorAll('option')].map((o) => o.value)).toEqual(['Dinner'])
  })

  it('leaves an expense from an earlier month out of this month', async () => {
    const { spend, open } = await openApp()
    await spend('Groceries', 5000, { date: '2020-01-15' })
    open()
    expect(await screen.findByText(/^Nothing yet/)).toBeVisible()
    expect(total()).toHaveTextContent('$0')
  })

  it('explains what is missing and saves nothing', async () => {
    const { user, state, open } = await openApp()
    open()
    await user.click(await screen.findByRole('button', { name: 'Add expense' }))
    expect(screen.getByText(/amount above zero/)).toBeVisible()
    expect(screen.getByText('Choose a category.')).toBeVisible()
    expect(state.ledger.expenses).toEqual([])
  })

  it('keeps what was typed when saving fails, then retries as the same expense', async () => {
    const { user, state, store, open } = await openApp()
    const real = store.addExpense
    // The save reaches the server, but the reply is lost.
    store.addExpense = vi.fn(async (e) => { await real(e); throw new StoreError('offline') })
    open()
    await user.type(await screen.findByLabelText('Amount'), '99')
    await user.click(button('+ Add a description'))
    await user.type(screen.getByLabelText(/Description/), 'Oil change')
    await choose(user, 'Bike servicing')
    await user.click(button('Add expense'))
    expect(await screen.findByRole('alert')).toHaveTextContent(/offline/)
    expect(screen.getByLabelText('Amount')).toHaveValue('99')
    expect(screen.getByLabelText(/Description/)).toHaveValue('Oil change')
    store.addExpense = real
    await user.click(button('Add expense'))
    await waitFor(() => expect(screen.getByLabelText('Amount')).toHaveValue(''))
    expect(state.ledger.expenses).toHaveLength(1)
  })

  it('saves once when tapped twice', async () => {
    const { user, store, open } = await openApp()
    const real = store.addExpense
    const add = vi.fn(async (e: Parameters<typeof real>[0]) => { await new Promise((r) => setTimeout(r, 20)); return real(e) })
    store.addExpense = add
    open()
    await user.type(await screen.findByLabelText('Amount'), '5')
    await choose(user, 'Shoes')
    await user.dblClick(button('Add expense'))
    await screen.findByText(/^Saved/)
    expect(add).toHaveBeenCalledTimes(1)
  })

  it('offers the categories used last as one-tap shortcuts', async () => {
    const { user, spend, open } = await openApp()
    await spend('Shoes', 100)
    open()
    await user.click(await screen.findByRole('button', { name: 'Shoes' }))
    expect(screen.getByLabelText('Category')).toHaveTextContent('Shoes')
    expect(groupPill('Occasional')).toHaveAttribute('aria-pressed', 'true')
  })

  it('keeps the shortcuts to the chosen group', async () => {
    const { user, spend, open } = await openApp()
    await spend('Shoes', 100)
    await spend('Rent', 100)
    open()
    expect(await screen.findByRole('button', { name: 'Rent' })).toBeVisible()
    await user.click(groupPill('Occasional'))
    expect(screen.queryByRole('button', { name: 'Rent' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Shoes' })).toBeVisible()
  })

  it('creates a category in place and selects it', async () => {
    const { user, state, open } = await openApp()
    open()
    await user.type(await screen.findByLabelText('Amount'), '20')
    await user.click(button('+ New category'))
    await user.selectOptions(within(screen.getByRole('group', { name: 'New category' })).getByLabelText('Group'), 'Lifestyle')
    await user.type(screen.getByLabelText('Category name'), 'Books{Enter}')
    await waitFor(() => expect(screen.getByLabelText('Category')).toHaveTextContent('Books'))
    expect(groupPill('Lifestyle')).toHaveAttribute('aria-pressed', 'true')
    expect(state.ledger.expenses).toEqual([])
    expect(screen.getByLabelText('Amount')).toHaveValue('20')
  })
})

describe('group and category', () => {
  const open = async () => {
    const app = await openApp()
    app.open()
    await screen.findByLabelText('Category')
    return app.user
  }
  const names = () => sheet().getAllByRole('button').map((b) => b.textContent).filter(Boolean)

  it('lists every category under its group until a group is chosen', async () => {
    const user = await open()
    await user.click(screen.getByLabelText('Category'))
    expect(names()).toEqual(expect.arrayContaining(['Rent', 'Restaurants', 'Shoes']))
    expect(sheet().getByText('Lifestyle')).toBeVisible()
    await user.click(sheet().getByRole('button', { name: 'Close' }))
    expect(groupPill('Lifestyle')).toHaveAttribute('aria-pressed', 'false')
    await user.click(groupPill('Lifestyle'))
    expect(groupPill('Lifestyle')).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByLabelText('Category'))
    expect(names()).toEqual(['Entertainment', 'Restaurants', 'Skincare'])
  })

  it('fills in the group when a category is chosen first', async () => {
    const user = await open()
    await pick(user, 'Category', 'Shoes')
    expect(groupPill('Occasional')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('clears a category that is not in the newly chosen group, and keeps one that is', async () => {
    const user = await open()
    await pick(user, 'Category', 'Shoes')
    await user.click(groupPill('Occasional'))
    expect(screen.getByLabelText('Category')).toHaveTextContent('Shoes')
    await user.click(groupPill('Lifestyle'))
    expect(screen.getByLabelText('Category')).toHaveTextContent('Choose a category')
    await pick(user, 'Category', 'Skincare')
    // Tapping the chosen group again clears it: the category stays and every group is listed again.
    await user.click(groupPill('Lifestyle'))
    expect(groupPill('Lifestyle')).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByLabelText('Category')).toHaveTextContent('Skincare')
    await user.click(screen.getByLabelText('Category'))
    expect(names()).toEqual(expect.arrayContaining(['Rent', 'Skincare', 'Shoes']))
  })

  it('searches the categories and takes the first match on Enter', async () => {
    const user = await open()
    await user.click(screen.getByLabelText('Category'))
    await user.type(sheet().getByLabelText('Search'), 'zzz')
    expect(sheet().getByText('Nothing matches “zzz”.')).toBeVisible()
    await user.clear(sheet().getByLabelText('Search'))
    await user.type(sheet().getByLabelText('Search'), 'GRO{Enter}')
    expect(screen.getByLabelText('Category')).toHaveTextContent('Groceries')
  })

  it('offers no search for a short list', async () => {
    const user = await open()
    await user.click(groupPill('Lifestyle'))
    await user.click(screen.getByLabelText('Category'))
    expect(sheet().queryByLabelText('Search')).toBeNull()
  })

  it('creates a group in place and selects it, without saving the expense', async () => {
    const { user, state, store, open: show } = await openApp()
    const addExpense = vi.spyOn(store, 'addExpense')
    show()
    await user.type(await screen.findByLabelText('Amount'), '20')
    await pick(user, 'Category', 'Shoes')
    await user.click(button('+ New group'))
    await user.type(sheet().getByLabelText('Group name'), 'Travel{Enter}')
    await waitFor(() => expect(groupPill('Travel')).toHaveAttribute('aria-pressed', 'true'))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByLabelText('Category')).toHaveTextContent('Choose a category')
    expect(screen.getByLabelText('Amount')).toHaveValue('20')
    expect(addExpense).not.toHaveBeenCalled()
    expect(state.ledger.expenses).toEqual([])
  })
})

describe('editing', () => {
  it('changes and deletes an expense, which can be brought back', async () => {
    const { user, state, spend, open } = await openApp()
    const { id } = await spend('Shoes', 6500, { name: 'Running shoes', description: 'Old pair' })
    location.hash = `#/expense/${id}`
    open()
    const amount = await screen.findByLabelText('Amount')
    expect(screen.getByLabelText(/Description/)).toHaveValue('Old pair')
    await user.clear(amount)
    await user.type(amount, '70')
    await user.click(button('Save expense'))
    const row = await thisMonthRow(/Running shoes/)
    expect(row).toHaveTextContent('$70')
    expect(state.ledger.expenses[0]!.cents).toBe(7000)

    await user.click(row)
    const deleteButton = await screen.findByRole('button', { name: 'Delete expense' })
    // Above the form, so it is in view without scrolling.
    expect(deleteButton.compareDocumentPosition(screen.getByLabelText('Amount')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()
    await user.click(deleteButton)
    await waitFor(() => expect(state.ledger.expenses).toEqual([]))
    // Back on the list it was opened from, with a way to take the delete back.
    expect(await screen.findByRole('button', { name: 'Add expense' })).toBeVisible()
    expect(screen.getByText('Deleted Running shoes, $70')).toBeVisible()
    await user.click(button('Undo'))
    expect(await thisMonthRow(/Running shoes/)).toHaveTextContent('$70')
  })
})
const thisMonthRow = (name: RegExp) => screen.findByRole('link', { name })

describe('reports', () => {
  it('shows totals, the regular total, and each purchase in a group', async () => {
    const { user, spend, open } = await openApp({ path: '/month' })
    await spend('Groceries', 10000)
    await spend('Shoes', 6500, { name: 'Running shoes', description: 'Old pair worn out' })
    await spend('Bike servicing', 3500)
    open()
    expect((await screen.findByText('Total spent')).parentElement).toHaveTextContent('$200')
    expect(screen.getByText('Without Occasional').parentElement).toHaveTextContent('$100')
    await user.click(screen.getByRole('link', { name: /^Occasional/ }))
    expect(await screen.findByText('2 purchases')).toBeVisible()
    const purchases = screen.getByRole('list', { name: 'Purchases' })
    expect(within(purchases).getByRole('link', { name: /Running shoes/ })).toHaveTextContent(/Shoes · Old pair worn out/)
    // With no name the category is the title, so the second line gives the group.
    expect(within(purchases).getByRole('link', { name: /Bike servicing/ })).toHaveTextContent('Bike servicingOccasional')
    await user.click(button(/^Bike servicing/))
    expect(within(purchases).getAllByRole('link')).toHaveLength(1)
  })

  it('lists the month’s purchases under their day with its total, the last added first', async () => {
    const { spend, open } = await openApp({ path: '/month' })
    const month = TODAY.slice(0, 8)
    for (const name of ['a', 'b', 'c', 'd', 'e', 'f'])
      await spend('Groceries', 100, { name, date: `${month}01`, id: `id-${name}` })
    open()
    const list = within(await screen.findByRole('list', { name: 'Purchases' }))
    const rows = list.getAllByRole('link')
    expect(rows).toHaveLength(6)
    expect(rows[0]).toHaveAttribute('href', expect.stringContaining('id-f'))
    const days = list.getAllByRole('heading', { level: 3 })
    expect(days).toHaveLength(1)
    expect(days[0]!.parentElement).toHaveTextContent('$6')
  })

  it('shows changes made on another device when the app comes back into view', async () => {
    const { spend, open } = await openApp({ path: '/month' })
    open()
    expect(await screen.findByText(/^Nothing in/)).toBeVisible()
    await spend('Groceries', 4200)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(await screen.findByText('Total spent')).toBeVisible()
  })
})

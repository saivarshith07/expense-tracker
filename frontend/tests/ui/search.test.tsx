import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { openApp } from './helpers.tsx'

const results = () => within(screen.getByRole('list', { name: 'Purchases' })).getAllByRole('link')
const box = () => screen.findByRole('searchbox', { name: 'Search your expenses' })

describe('search', () => {
  it('is one tap from the add page and finds expenses from any month, with their count and total', async () => {
    const { user, spend, open } = await openApp()
    await spend('Restaurants', 86000, { name: 'Dinner with Ravi' })
    await spend('Restaurants', 40000, { name: 'Dinner at home', date: '2020-05-01' })
    await spend('Shoes', 650000)
    open()
    await user.click(await screen.findByRole('link', { name: 'Search expenses' }))
    await user.type(await box(), 'dinner')
    expect(results().map((row) => row.textContent)).toEqual([
      expect.stringContaining('Dinner with Ravi'), expect.stringContaining('Dinner at home'),
    ])
    expect(screen.getByText('2 expenses').parentElement).toHaveTextContent('$1,260')
    expect(location.hash).toBe('#/search?q=dinner')
  })

  it('says so when nothing matches, and explains itself before anything is typed', async () => {
    const { user, spend, open } = await openApp({ path: '/search' })
    await spend('Shoes', 6500)
    open()
    expect(await screen.findByText(/^Looks through every expense/)).toBeVisible()
    await user.type(await box(), 'zzz')
    expect(screen.getByText('Nothing matches “zzz”.')).toBeVisible()
    expect(screen.queryByRole('list', { name: 'Purchases' })).toBeNull()
    await user.clear(await box())
    expect(screen.getByText(/^Looks through every expense/)).toBeVisible()
    expect(location.hash).toBe('#/search')
  })

  it('keeps the results when coming back from an expense', async () => {
    const { user, spend, open } = await openApp({ path: '/search?q=shoes' })
    await spend('Shoes', 6500, { name: 'Running shoes' })
    open()
    expect(await box()).toHaveValue('shoes')
    expect(screen.getByText('1 expense')).toBeVisible()
    await user.click(results()[0]!)
    await user.click(await screen.findByRole('button', { name: 'Back' }))
    expect(await box()).toHaveValue('shoes')
    expect(results()).toHaveLength(1)
  })
})

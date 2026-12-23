import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { addDays } from '../../src/domain/dates.ts'
import { rangeFor } from '../../src/domain/insights.ts'
import { openApp, TODAY } from './helpers.tsx'

const region = (name: string) => within(screen.getByRole('region', { name }))

describe('insights', () => {
  it('opens from the menu on this month, with the total, the split and what was bought most', async () => {
    const { user, spend, open } = await openApp()
    await spend('Restaurants', 80000, { name: 'Dinner' })
    await spend('Restaurants', 60000, { name: 'dinner' })
    await spend('Rent', 1000000)
    open()
    await user.click(await screen.findByRole('link', { name: 'Insights' }))
    expect((await screen.findByText('Total spent')).parentElement).toHaveTextContent('$11,400')
    expect(screen.getByRole('link', { name: 'Month' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByText('Expenses', { selector: 'dt' }).parentElement).toHaveTextContent('3')
    expect(screen.getByText('Biggest').parentElement).toHaveTextContent('$10,000Rent')

    const split = region('Where it went')
    expect(split.getByRole('img')).toHaveAccessibleName('Split by group: Essentials 88%, Lifestyle 12%')
    expect(split.getAllByRole('listitem').map((row) => row.textContent)).toEqual([
      'Essentials1 expense88%$10,000', 'Lifestyle2 expenses12%$1,400',
    ])
    expect(region('Top categories').getAllByRole('link').map((row) => row.textContent)).toEqual([
      'Rentonce$10,000', 'Restaurants2 times · about $700 each$1,400',
    ])
    const most = region('What you bought most').getByRole('link')
    expect(most).toHaveTextContent('dinner2 times · about $700 each$1,400')
    expect(most).toHaveAttribute('href', '#/search?q=dinner')
  })

  it('reads out the highest bar, then whichever is tapped', async () => {
    const { user, spend, open } = await openApp({ path: '/insights/week' })
    const { start } = rangeFor('week', TODAY)
    await spend('Rent', 500000, { date: start })
    await spend('Shoes', 20000, { date: TODAY })
    open()
    const chart = within(await screen.findByRole('group', { name: 'Spending by day' }))
    const bars = chart.getAllByRole('button')
    expect(bars).toHaveLength(7)
    // Monday holds the most, so it is the one read out to begin with.
    expect(bars[0]).toHaveAttribute('aria-pressed', 'true')
    expect(region('Day by day').getByText(/\$5,[02]00/)).toBeVisible()
    const empty = bars.find((bar) => bar.getAttribute('aria-label')!.endsWith('$0'))!
    await user.click(empty)
    expect(empty).toHaveAttribute('aria-pressed', 'true')
    expect(bars.filter((bar) => bar.getAttribute('aria-pressed') === 'true')).toHaveLength(1)
    expect(region('Day by day').getByText('$0')).toBeVisible()
  })

  it('steps back to earlier periods and not past today, and says when a period is empty', async () => {
    const { user, spend, open } = await openApp({ path: '/insights/week' })
    await spend('Shoes', 6500, { date: addDays(rangeFor('week', TODAY).start, -3) })
    open()
    expect(await screen.findByRole('heading', { name: 'This week' })).toBeVisible()
    expect(screen.getByText('Nothing in this week')).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Next week' })).toBeNull()
    await user.click(screen.getByRole('link', { name: 'Previous week' }))
    expect(await screen.findByRole('heading', { name: 'Last week' })).toBeVisible()
    expect(screen.getByText('Total spent').parentElement).toHaveTextContent('$65')
    await user.click(screen.getByRole('link', { name: 'Next week' }))
    expect(await screen.findByRole('heading', { name: 'This week' })).toBeVisible()
  })

  it('shows the year as twelve bars and falls back to now for a date still to come', async () => {
    const { spend, open } = await openApp({ path: '/insights/year/2999-01-01' })
    await spend('Shoes', 6500)
    open()
    expect(await screen.findByRole('heading', { name: TODAY.slice(0, 4) })).toBeVisible()
    expect(within(screen.getByRole('group', { name: 'Spending by month' })).getAllByRole('button')).toHaveLength(12)
  })

  it('offers the rest of a long list on request', async () => {
    const { user, spend, open } = await openApp({ path: '/insights/month' })
    for (const name of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) await spend('Groceries', 100, { name })
    open()
    const most = within(await screen.findByRole('region', { name: 'What you bought most' }))
    expect(most.getAllByRole('link')).toHaveLength(6)
    await user.click(most.getByRole('button', { name: 'Show all 7' }))
    expect(most.getAllByRole('link')).toHaveLength(7)
    expect(most.queryByRole('button', { name: /Show all/ })).toBeNull()
  })
})

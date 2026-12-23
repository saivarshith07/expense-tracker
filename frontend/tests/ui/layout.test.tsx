import { screen } from '@testing-library/react'
import { iconFor } from '../../src/ui/CategoryIcon.tsx'
import { describe, expect, it } from 'vitest'
import { button, openApp, TODAY } from './helpers.tsx'

describe('menu', () => {
  it('opens, goes to a page and closes again', async () => {
    const { user, open } = await openApp()
    open()
    const opener = await screen.findByRole('button', { name: 'Open menu' })
    expect(opener).toHaveAttribute('aria-expanded', 'false')
    await user.click(opener)
    expect(opener).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('link', { name: 'Add expense' })).toHaveFocus()
    await user.click(screen.getByRole('link', { name: 'By year' }))
    expect(await screen.findByText(/^Nothing in/)).toBeVisible()
    expect(opener).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes with Escape and gives the focus back', async () => {
    const { user, open } = await openApp()
    open()
    const opener = await screen.findByRole('button', { name: 'Open menu' })
    await user.click(opener)
    await user.keyboard('{Escape}')
    expect(opener).toHaveAttribute('aria-expanded', 'false')
    expect(opener).toHaveFocus()
  })

  it('shows Friends to the admin', async () => {
    const { open } = await openApp()
    open()
    expect(await screen.findByRole('link', { name: 'Friends' })).toBeVisible()
  })

  it('logs out from the menu', async () => {
    const { user, session, open } = await openApp()
    open()
    await user.click(await screen.findByRole('button', { name: 'Open menu' }))
    await user.click(button('Log out'))
    expect(session.logOut).toHaveBeenCalledTimes(1)
  })

  it('opens the add page for an old or unknown address', async () => {
    const { open } = await openApp({ path: '/add' })
    open()
    expect(await screen.findByRole('button', { name: 'Add expense' })).toBeVisible()
    expect(button('Open menu')).toBeVisible()
  })
})

describe('going back', () => {
  const addButton = () => screen.findByRole('button', { name: 'Add expense' })

  it('has nowhere to go back to from the add page', async () => {
    const { open } = await openApp()
    open()
    await addButton()
    expect(screen.queryByRole('link', { name: /^Back/ })).toBeNull()
  })

  it.each(['/month', '/year', '/categories', '/settings'])('leads from %s to the add page', async (path) => {
    const { user, open } = await openApp({ path })
    open()
    await user.click(await screen.findByRole('link', { name: 'Back to Add expense' }))
    expect(await addButton()).toBeVisible()
  })

  it('leads from Friends to Settings', async () => {
    const { user, open } = await openApp({ path: '/friends' })
    open()
    await user.click(await screen.findByRole('link', { name: 'Back to Settings' }))
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeVisible()
  })

  it('leads from a group to the month or year it was showing', async () => {
    const { user, spend, category, open } = await openApp()
    await spend('Shoes', 6500)
    location.hash = `#/group/${category('Shoes').groupId}/${TODAY.slice(0, 4)}`
    open()
    await user.click(await screen.findByRole('link', { name: `Back to ${TODAY.slice(0, 4)}` }))
    expect(await screen.findByText('Average a month')).toBeVisible()
  })

  it('returns from an expense to the list it was opened from', async () => {
    const { user, spend, open } = await openApp({ path: '/month' })
    await spend('Shoes', 6500, { name: 'Running shoes' })
    open()
    await user.click(await screen.findByRole('link', { name: /Running shoes/ }))
    await user.click(await screen.findByRole('button', { name: 'Back' }))
    expect(await screen.findByText('Total spent')).toBeVisible()
  })

  it('leads to the add page from an expense that was opened directly', async () => {
    const { user, spend, open } = await openApp()
    const { id } = await spend('Shoes', 6500)
    location.hash = `#/expense/${id}`
    open()
    await user.click(await screen.findByRole('link', { name: 'Back to Add expense' }))
    expect(await addButton()).toBeVisible()
  })
})

describe('category icons', () => {
  it.each([
    ['Fuel & transport', 'Fuel'], ['Restaurants', 'Utensils'], ['Swiggy orders', 'Utensils'], ['Bike servicing', 'Wrench'],
    ['Groceries', 'ShoppingCart'], ['Cab to office', 'Bus'], ['Something of my own', 'Wallet'],
  ])('gives %s the %s icon', (category, icon) => expect(iconFor(category).displayName).toBe(icon))
})

import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { takeLoginProblem } from '../../src/features/login/loginProblem.ts'
import { button, openApp } from './helpers.tsx'

const section = (name: string) => within(screen.getByRole('region', { name }))

describe('groups and categories', () => {
  it('creates a group here, ready to use for a new category', async () => {
    const { user, state, open } = await openApp({ path: '/categories' })
    open()
    await user.click(await screen.findByRole('button', { name: 'New group' }))
    await user.type(screen.getByLabelText('Group name'), 'Travel')
    await user.click(button('Add group'))
    expect(await screen.findByRole('region', { name: 'Travel' })).toBeVisible()
    await user.click(button('Add category to Travel'))
    expect(screen.getByLabelText('Group')).toHaveDisplayValue('Travel')
    await user.type(screen.getByLabelText('Category name'), 'Flights')
    await user.click(button('Add category'))
    await waitFor(() => expect(section('Travel').getByText('Flights')).toBeVisible())
    expect(state.ledger.groups.at(-1)).toMatchObject({ name: 'Travel', nowAndThen: false, position: 3 })
  })

  it('refuses a repeated group name in plain words', async () => {
    const { user, open } = await openApp({ path: '/categories' })
    open()
    await user.click(await screen.findByRole('button', { name: 'New group' }))
    await user.type(screen.getByLabelText('Group name'), 'essentials')
    await user.click(button('Add group'))
    expect(await screen.findByRole('alert')).toHaveTextContent('already in your list')
  })

  it('will not remove a group that still has categories', async () => {
    const { user, state, open } = await openApp({ path: '/categories' })
    open()
    await user.click(await screen.findByRole('button', { name: 'Edit group Lifestyle' }))
    await user.click(button('Remove group'))
    expect(await screen.findByRole('alert')).toHaveTextContent(/Move its categories/)
    expect(state.ledger.groups).toHaveLength(3)
  })

  it('warns before moving past expenses', async () => {
    const { user, state, spend, category, open } = await openApp({ path: '/categories' })
    await spend('Shoes', 100)
    open()
    await user.click(await screen.findByRole('button', { name: 'Edit Shoes' }))
    await user.selectOptions(screen.getByLabelText('Group'), 'Lifestyle')
    expect(screen.getByText('This also moves its 1 past expense.')).toBeVisible()
    await user.click(button('Save'))
    await waitFor(() => expect(section('Lifestyle').getByText('Shoes')).toBeVisible())
    expect(category('Shoes').groupId).toBe(state.ledger.groups[1]!.id)
  })

  it('keeps totals for a removed category and offers to restore it by name', async () => {
    const { user, spend, category, open } = await openApp({ path: '/categories' })
    await spend('Shoes', 6500)
    open()
    await user.click(await screen.findByRole('button', { name: 'Edit Shoes' }))
    await user.click(button('Remove'))
    await waitFor(() => expect(section('Removed').getByText('Shoes')).toBeVisible())
    await user.click(screen.getByRole('link', { name: 'Month' }))
    expect(await screen.findByText('Total spent')).toBeVisible()
    await user.click(screen.getByRole('link', { name: 'Add' }))
    expect(screen.queryByRole('button', { name: 'Shoes' })).toBeNull()
    await user.click(button('+ New category'))
    await user.type(screen.getByLabelText('Category name'), 'shoes')
    await user.click(button('Restore it'))
    await waitFor(() => expect(category('Shoes').hidden).toBe(false))
    expect(screen.getAllByRole('button', { name: 'Shoes' })[0]).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('friends', () => {
  it('is only for the admin', async () => {
    const { store, open } = await openApp({ path: '/friends', admin: false })
    const list = vi.spyOn(store, 'listFriends')
    open()
    expect(await screen.findByText(/^Nothing in/)).toBeVisible()
    expect(list).not.toHaveBeenCalled()
  })
  it('invites and removes, asking first', async () => {
    const { user, state, open } = await openApp({ path: '/friends' })
    open()
    await user.type(await screen.findByLabelText(/email/), ' Friend@Example.com ')
    await user.click(button('Invite'))
    expect(await screen.findByText('friend@example.com')).toBeVisible()
    await user.click(button('Remove'))
    expect(state.friends).toHaveLength(2)
    await user.click(button('Remove'))
    await waitFor(() => expect(state.friends).toHaveLength(1))
  })
})

describe('coming back from a refused login', () => {
  it.each([
    ['https://x.test/app/?error=access_denied&error_description=not_invited', 'not-invited'],
    ['https://x.test/app/#error=server_error&error_description=not_invited', 'not-invited'],
    ['https://x.test/app/#error=server_error&error_description=Other', 'failed'],
  ])('reads %s', (url, expected) => {
    const replace = vi.fn()
    expect(takeLoginProblem(new URL(url), replace)).toBe(expected)
    expect(replace).toHaveBeenCalledWith('/app/')
  })
  it('leaves normal addresses alone', () => {
    const replace = vi.fn()
    expect(takeLoginProblem(new URL('https://x.test/app/#/month/2026-12'), replace)).toBeNull()
    expect(replace).not.toHaveBeenCalled()
  })
})

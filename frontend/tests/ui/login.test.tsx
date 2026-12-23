import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { StoreError } from '../../src/data/errors.ts'
import { LoginScreen } from '../../src/features/login/LoginScreen.tsx'
import { button } from './helpers.tsx'

function openLogin() {
  const session = {
    watch: () => () => {}, logOut: vi.fn(async () => {}),
    sendCode: vi.fn(async (_email: string) => {}), logIn: vi.fn(async (_email: string, _code: string) => {}),
  }
  render(<LoginScreen session={session} />)
  return { session, user: userEvent.setup() }
}

describe('login', () => {
  it('emails a code and logs in with it', async () => {
    const { session, user } = openLogin()
    location.hash = '#/settings'
    await user.type(screen.getByLabelText('Your email'), ' Me@Example.com ')
    await user.click(button('Email me a code'))
    expect(session.sendCode).toHaveBeenCalledWith('me@example.com')
    await user.type(await screen.findByLabelText('Code'), '123 456')
    await user.click(button('Log in'))
    expect(session.logIn).toHaveBeenCalledWith('me@example.com', '123456')
    await waitFor(() => expect(location.hash).toBe('#/'))
  })

  it('checks the email and the code before sending them', async () => {
    const { session, user } = openLogin()
    await user.type(screen.getByLabelText('Your email'), 'me@')
    await user.click(button('Email me a code'))
    expect(screen.getByText('Enter your full email address.')).toBeVisible()
    await user.type(screen.getByLabelText('Your email'), 'example.com')
    await user.click(button('Email me a code'))
    await user.type(await screen.findByLabelText('Code'), '123')
    await user.click(button('Log in'))
    expect(screen.getByText('Enter the whole code from the email.')).toBeVisible()
    expect(session.sendCode).toHaveBeenCalledTimes(1)
    expect(session.logIn).not.toHaveBeenCalled()
  })

  it('stays on the email step and explains when the person isn’t invited', async () => {
    const { session, user } = openLogin()
    session.sendCode.mockRejectedValue(new StoreError('not-invited'))
    await user.type(screen.getByLabelText('Your email'), 'me@example.com')
    await user.click(button('Email me a code'))
    expect(await screen.findByRole('alert')).toHaveTextContent('invite-only')
    expect(screen.queryByLabelText('Code')).toBeNull()
  })

  it('explains a wrong code and can send a new one', async () => {
    const { session, user } = openLogin()
    session.logIn.mockRejectedValue(new StoreError('bad-code'))
    await user.type(screen.getByLabelText('Your email'), 'me@example.com')
    await user.click(button('I already have a code'))
    expect(session.sendCode).not.toHaveBeenCalled()
    await user.type(screen.getByLabelText('Code'), '000000')
    location.hash = '#/settings'
    await user.click(button('Log in'))
    expect(await screen.findByRole('alert')).toHaveTextContent('wrong or too old')
    expect(location.hash).toBe('#/settings')
    await user.click(button('Send a new code'))
    expect(await screen.findByText('New code sent.')).toBeVisible()
    expect(screen.getByLabelText('Code')).toHaveValue('')
    expect(session.sendCode).toHaveBeenCalledWith('me@example.com')
  })
})

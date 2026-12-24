import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ForgotPasswordForm } from '../forgot-password-form'
import { ResetPasswordForm } from '../reset-password-form'

const answer = (status: number, body: object) =>
  jest
    .fn()
    .mockResolvedValue({ ok: status < 300, status, json: () => Promise.resolve(body) } as Response)

beforeEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('ForgotPasswordForm', () => {
  it('confirms without saying whether the account exists', async () => {
    global.fetch = answer(202, { ok: true })
    render(<ForgotPasswordForm />)
    await userEvent.type(screen.getByLabelText('Email'), 'lan@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }))
    expect(await screen.findByRole('status')).toHaveTextContent(
      'If an account exists for that email, we sent a reset link.'
    )
  })

  it('says when email recovery is not set up', async () => {
    global.fetch = answer(503, { code: 'PASSWORD_RECOVERY_UNAVAILABLE' })
    render(<ForgotPasswordForm />)
    await userEvent.type(screen.getByLabelText('Email'), 'lan@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('not set up')
  })
})

describe('ResetPasswordForm', () => {
  it('takes the token from the address, removes it and sends the new password', async () => {
    window.history.replaceState(null, '', '/reset-password#token=tok-1')
    global.fetch = answer(200, { ok: true })
    render(<ResetPasswordForm />)
    await userEvent.type(await screen.findByLabelText('New password'), 'a-long-enough-password')
    await userEvent.type(screen.getByLabelText('Repeat password'), 'a-long-enough-password')
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Your password was changed')
    expect(window.location.hash).toBe('')
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/account/reset-password',
        expect.objectContaining({
          body: JSON.stringify({ token: 'tok-1', newPassword: 'a-long-enough-password' }),
        })
      )
    )
  })

  it('offers a new link when there is no token or it has expired', async () => {
    render(<ResetPasswordForm />)
    expect(await screen.findByRole('alert')).toHaveTextContent('invalid or has expired')
    expect(screen.getByRole('link', { name: 'Request a new link' })).toHaveAttribute(
      'href',
      '/forgot-password'
    )
  })
})

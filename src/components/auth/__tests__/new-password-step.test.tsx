import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '@/services/api/api-error'
import { NewPasswordStep } from '../new-password-step'

const post = jest.fn()

jest.mock('@/services/api/clients', () => ({
  storefrontApi: { post: (...args: unknown[]) => post(...args) },
}))

const onDone = jest.fn()
const onExpired = jest.fn()

beforeEach(() => {
  post.mockReset()
  onDone.mockReset()
  onExpired.mockReset()
})

async function submit(next: string, repeat: string) {
  const user = userEvent.setup()
  render(
    <NewPasswordStep
      token="challenge-1"
      onDone={onDone}
      onExpired={onExpired}
      onRestart={() => {}}
    />
  )
  await user.type(screen.getByLabelText('New password'), next)
  await user.type(screen.getByLabelText('Repeat new password'), repeat)
  await user.click(screen.getByRole('button', { name: 'Set password' }))
}

const apiError = (status: number, code: string, fieldErrors?: Record<string, string[]>) =>
  new ApiError({ kind: 'http', status, code, message: code, fieldErrors })

describe('NewPasswordStep', () => {
  it('sends the new password with the challenge token', async () => {
    post.mockResolvedValue({ data: { changed: true } })

    await submit('my-own-password', 'my-own-password')

    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(post).toHaveBeenCalledWith(
      '/auth/password/initial',
      { challengeToken: 'challenge-1', newPassword: 'my-own-password' },
      { skipUnauthorizedHandler: true }
    )
  })

  it.each([
    ['short', 'short', 'Use at least 10 characters.'],
    ['my-own-password', 'my-other-password', 'The two passwords do not match.'],
  ])('refuses %s / %s before calling the server', async (next, repeat, message) => {
    await submit(next, repeat)

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(post).not.toHaveBeenCalled()
  })

  it('shows the field error of the server', async () => {
    post.mockRejectedValue(
      apiError(422, 'VALIDATION_FAILED', {
        newPassword: ['New password must differ from the temporary password'],
      })
    )

    await submit('temporary-password', 'temporary-password')

    expect(
      await screen.findByText('New password must differ from the temporary password')
    ).toBeInTheDocument()
    expect(onDone).not.toHaveBeenCalled()
  })

  it('sends the person back to sign in when the step expired', async () => {
    post.mockRejectedValue(apiError(401, 'PASSWORD_CHALLENGE_EXPIRED'))

    await submit('my-own-password', 'my-own-password')

    await waitFor(() => expect(onExpired).toHaveBeenCalled())
  })
})

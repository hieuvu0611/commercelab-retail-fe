import { handleForgotPassword, handleResetPassword } from '../password-recovery'
import { IamError } from '../types'

const client = (overrides: Partial<Parameters<typeof handleForgotPassword>[0]['iam']> = {}) => ({
  requestPasswordReset: jest.fn().mockResolvedValue(undefined),
  resetPassword: jest.fn().mockResolvedValue(undefined),
  ...overrides,
})

const failing = (status: number, code: string, errors: Record<string, string[]> = {}) =>
  jest.fn().mockRejectedValue(new IamError(status, code, errors))

describe('forgotten password', () => {
  it('passes the email and the visitor address on and answers 202', async () => {
    const iam = client()
    const result = await handleForgotPassword({
      body: { email: 'lan@example.com' },
      iam,
      clientAddress: '203.0.113.9',
    })
    expect(result.status).toBe(202)
    expect(iam.requestPasswordReset).toHaveBeenCalledWith('lan@example.com', '203.0.113.9')
  })

  it.each([
    [429, 'TOO_MANY_ATTEMPTS', 429, 'TOO_MANY_ATTEMPTS'],
    [503, 'PASSWORD_RECOVERY_UNAVAILABLE', 503, 'PASSWORD_RECOVERY_UNAVAILABLE'],
    [500, 'INTERNAL_ERROR', 503, 'SERVICE_UNAVAILABLE'],
  ])('maps %i %s', async (status, code, expectedStatus, expectedCode) => {
    const iam = client({ requestPasswordReset: failing(status, code) })
    const result = await handleForgotPassword({ body: { email: 'lan@example.com' }, iam })
    expect(result).toEqual({ status: expectedStatus, body: { code: expectedCode } })
  })

  it('refuses a request without an email', async () => {
    const iam = client()
    expect((await handleForgotPassword({ body: {}, iam })).status).toBe(400)
    expect(iam.requestPasswordReset).not.toHaveBeenCalled()
  })

  it('reports an invalid link and the password rules', async () => {
    const body = { token: 't', newPassword: 'a-long-enough-password' }
    expect(
      await handleResetPassword({
        body,
        iam: client({ resetPassword: failing(400, 'RESET_LINK_INVALID') }),
      })
    ).toEqual({ status: 400, body: { code: 'RESET_LINK_INVALID' } })
    const fieldErrors = { newPassword: ['Too short'] }
    expect(
      await handleResetPassword({
        body,
        iam: client({ resetPassword: failing(422, 'VALIDATION_FAILED', fieldErrors) }),
      })
    ).toEqual({ status: 422, body: { code: 'VALIDATION_FAILED', fieldErrors } })
    expect((await handleResetPassword({ body, iam: client() })).status).toBe(200)
  })
})

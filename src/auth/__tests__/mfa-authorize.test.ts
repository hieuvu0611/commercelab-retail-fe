import { createAuthCallbacks } from '../callbacks'
import { decodeMfaChallenge, MfaRequiredError } from '../mfa-challenge'
import { IamError, type IamClient } from '../types'

const session = {
  user: { id: 'staff-1', name: 'Staff', email: 's@example.com', roles: [], warehouseScopes: [] },
  accessToken: 'a',
  refreshToken: 'r',
  accessTokenExpires: 1,
}

function authorizeWith(iam: Partial<IamClient>) {
  return createAuthCallbacks({ iam: iam as IamClient }).authorize
}

describe('authorize with a second factor', () => {
  it('hands the challenge to the sign-in form instead of creating a session', async () => {
    const authorize = authorizeWith({
      login: jest.fn().mockRejectedValue(new MfaRequiredError({ token: 't.o.k', enrolled: true })),
    })

    const error = await authorize({ email: 's@example.com', password: 'p' }).catch((e) => e)

    expect(decodeMfaChallenge(error.message)).toEqual({ token: 't.o.k', enrolled: true })
  })

  it('creates the session once the code is verified', async () => {
    const verifyMfa = jest.fn().mockResolvedValue(session)
    const authorize = authorizeWith({ verifyMfa })

    await expect(authorize({ challengeToken: 't', code: '123456' })).resolves.toMatchObject({
      id: 'staff-1',
    })
    expect(verifyMfa).toHaveBeenCalledWith('t', { code: '123456' })
  })

  it('rejects a wrong code and reports an expired challenge', async () => {
    const wrong = authorizeWith({
      verifyMfa: jest.fn().mockRejectedValue(new IamError(401, 'INVALID_MFA_CODE')),
    })
    const expired = authorizeWith({
      verifyMfa: jest.fn().mockRejectedValue(new IamError(401, 'MFA_CHALLENGE_EXPIRED')),
    })

    await expect(wrong({ challengeToken: 't', code: '000000' })).resolves.toBeNull()
    await expect(expired({ challengeToken: 't', code: '000000' })).rejects.toThrow(
      'MFA_CHALLENGE_EXPIRED'
    )
  })
})

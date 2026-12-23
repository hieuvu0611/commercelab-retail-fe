import { storefrontApi } from '@/services/api/clients'

const quiet = { skipUnauthorizedHandler: true } as const

export async function enrollMfa(
  challengeToken: string
): Promise<{ secret: string; otpauthUri: string }> {
  const { data } = await storefrontApi.post<{ secret: string; otpauthUri: string }>(
    '/auth/mfa/enroll',
    { challengeToken },
    quiet
  )
  return data
}

export async function activateMfa(challengeToken: string, code: string): Promise<string[]> {
  const { data } = await storefrontApi.post<{ recoveryCodes: string[] }>(
    '/auth/mfa/activate',
    { challengeToken, code: code.trim() },
    quiet
  )
  return data.recoveryCodes
}

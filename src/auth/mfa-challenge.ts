const PREFIX = 'MFA_CHALLENGE'
const SEPARATOR = ':'

export interface MfaChallenge {
  token: string
  enrolled: boolean
}

export type MfaProof = { code: string } | { recoveryCode: string }

export class MfaRequiredError extends Error {
  constructor(readonly challenge: MfaChallenge) {
    super('MFA_REQUIRED')
    this.name = 'MfaRequiredError'
  }
}

export function encodeMfaChallenge({ token, enrolled }: MfaChallenge): string {
  return [PREFIX, enrolled ? '1' : '0', token].join(SEPARATOR)
}

export function decodeMfaChallenge(error: string | null | undefined): MfaChallenge | null {
  const [prefix, enrolled, token] = (error ?? '').split(SEPARATOR)
  return prefix === PREFIX && token ? { token, enrolled: enrolled === '1' } : null
}

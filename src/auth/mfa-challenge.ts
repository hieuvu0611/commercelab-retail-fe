const PREFIX = 'MFA_CHALLENGE'
const SEPARATOR = ':'
const PASSWORD_STATE = 'P'

export interface MfaChallenge {
  token: string
  enrolled: boolean
  kind?: 'PASSWORD'
}

export type MfaProof = { code: string } | { recoveryCode: string }

export class MfaRequiredError extends Error {
  constructor(readonly challenge: MfaChallenge) {
    super('MFA_REQUIRED')
    this.name = 'MfaRequiredError'
  }
}

export function encodeMfaChallenge({ token, enrolled, kind }: MfaChallenge): string {
  const state = kind === 'PASSWORD' ? PASSWORD_STATE : enrolled ? '1' : '0'
  return [PREFIX, state, token].join(SEPARATOR)
}

export function decodeMfaChallenge(error: string | null | undefined): MfaChallenge | null {
  const [prefix, state, token] = (error ?? '').split(SEPARATOR)
  if (prefix !== PREFIX || !token) return null
  if (state === PASSWORD_STATE) return { token, enrolled: false, kind: 'PASSWORD' }
  return { token, enrolled: state === '1' }
}

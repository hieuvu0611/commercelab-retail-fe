import { z } from 'zod'
import { IamError, type IamClient } from './types'

type RecoveryClient = Pick<IamClient, 'requestPasswordReset' | 'resetPassword'>

const forgotSchema = z.object({ email: z.string().min(1) })
const resetSchema = z.object({ token: z.string().min(1), newPassword: z.string().min(1) })

export interface RecoveryResult {
  status: number
  body: Record<string, unknown>
}

function failure(error: unknown): RecoveryResult {
  if (error instanceof IamError) {
    if (error.status === 429) return { status: 429, body: { code: 'TOO_MANY_ATTEMPTS' } }
    if (error.status === 422)
      return { status: 422, body: { code: error.code, fieldErrors: error.fieldErrors } }
    if (error.code === 'RESET_LINK_INVALID' || error.code === 'PASSWORD_RECOVERY_UNAVAILABLE')
      return { status: error.status, body: { code: error.code } }
  }
  return { status: 503, body: { code: 'SERVICE_UNAVAILABLE' } }
}

export async function handleForgotPassword({
  body,
  iam,
  clientAddress,
}: {
  body: unknown
  iam: RecoveryClient
  clientAddress?: string
}): Promise<RecoveryResult> {
  const parsed = forgotSchema.safeParse(body)
  if (!parsed.success) return { status: 400, body: { code: 'INVALID_REQUEST' } }
  try {
    await iam.requestPasswordReset(parsed.data.email, clientAddress)
    return { status: 202, body: { ok: true } }
  } catch (error) {
    return failure(error)
  }
}

export async function handleResetPassword({
  body,
  iam,
}: {
  body: unknown
  iam: RecoveryClient
}): Promise<RecoveryResult> {
  const parsed = resetSchema.safeParse(body)
  if (!parsed.success) return { status: 400, body: { code: 'INVALID_REQUEST' } }
  try {
    await iam.resetPassword(parsed.data.token, parsed.data.newPassword)
    return { status: 200, body: { ok: true } }
  } catch (error) {
    return failure(error)
  }
}

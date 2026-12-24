import { NextResponse, type NextRequest } from 'next/server'
import { iam } from '@/auth/auth-options'
import { forwardedClientAddress } from '@/auth/client-address'
import { handleForgotPassword } from '@/auth/password-recovery'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => undefined)
  const result = await handleForgotPassword({
    body,
    iam,
    clientAddress: forwardedClientAddress(request.headers.get('x-forwarded-for')),
  })
  return NextResponse.json(result.body, {
    status: result.status,
    headers: { 'Cache-Control': 'no-store' },
  })
}

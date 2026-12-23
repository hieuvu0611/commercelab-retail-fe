import { NextResponse, type NextRequest } from 'next/server'
import { iam } from '@/auth/auth-options'
import { forwardedClientAddress } from '@/auth/client-address'
import { handleRegister } from '@/auth/register'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => undefined)
  const result = await handleRegister({
    body,
    iam,
    clientAddress: forwardedClientAddress(request.headers.get('x-forwarded-for')),
  })
  return NextResponse.json(result.body, {
    status: result.status,
    headers: { 'Cache-Control': 'no-store' },
  })
}

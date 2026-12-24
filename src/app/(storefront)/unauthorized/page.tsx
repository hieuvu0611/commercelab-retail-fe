import type { Metadata } from 'next'
import { UnauthorizedMessage } from '@/components/account/unauthorized-message'

export const metadata: Metadata = {
  title: 'No access — CommerceLab Retail',
}

export default function UnauthorizedPage() {
  return <UnauthorizedMessage />
}

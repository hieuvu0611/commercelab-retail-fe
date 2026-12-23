import type { Metadata } from 'next'
import { LegalPage } from '@/components/layout/legal-page'

export const metadata: Metadata = {
  title: 'Returns and refunds — CommerceLab Retail',
  robots: { index: false },
}

export default function ReturnsPage() {
  return <LegalPage document="returns" />
}

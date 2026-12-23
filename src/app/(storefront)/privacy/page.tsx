import type { Metadata } from 'next'
import { LegalPage } from '@/components/layout/legal-page'

export const metadata: Metadata = {
  title: 'Privacy — CommerceLab Retail',
  robots: { index: false },
}

export default function PrivacyPage() {
  return <LegalPage document="privacy" />
}

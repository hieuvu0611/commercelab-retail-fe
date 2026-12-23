import type { Metadata } from 'next'
import { LegalPage } from '@/components/layout/legal-page'

export const metadata: Metadata = {
  title: 'Terms of sale — CommerceLab Retail',
  robots: { index: false },
}

export default function TermsPage() {
  return <LegalPage document="terms" />
}

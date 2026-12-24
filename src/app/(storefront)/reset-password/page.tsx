import type { Metadata } from 'next'
import { ResetPasswordForm } from '@/components/auth/reset-password-form'

export const metadata: Metadata = {
  title: 'Choose a new password — CommerceLab Retail',
  robots: { index: false },
}

export default function Page() {
  return <ResetPasswordForm />
}

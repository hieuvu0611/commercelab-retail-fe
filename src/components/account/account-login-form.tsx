'use client'

import { LoginForm } from '@/components/auth/login-form'
import { useI18n } from '@/i18n'

export function AccountLoginForm({
  callbackUrl,
  registerHref,
  isDeleted,
}: {
  callbackUrl: string
  registerHref: string
  isDeleted: boolean
}) {
  const { t } = useI18n()
  return (
    <LoginForm
      callbackUrl={callbackUrl}
      registerHref={registerHref}
      statusMessage={isDeleted ? t('my.delete.done') : undefined}
    />
  )
}

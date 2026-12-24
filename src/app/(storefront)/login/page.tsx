import type { Metadata } from 'next'
import { AccountLoginForm } from '@/components/account/account-login-form'
import { STOREFRONT_ROUTES } from '@/configs/navigation'
import { safeCallbackUrl } from '@/utils/safe-redirect'

export const metadata: Metadata = {
  title: 'Sign in — CommerceLab Retail',
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; deleted?: string }>
}) {
  const { callbackUrl, deleted } = await searchParams
  const target = safeCallbackUrl(callbackUrl)
  const registerHref =
    target === '/'
      ? STOREFRONT_ROUTES.register
      : `${STOREFRONT_ROUTES.register}?callbackUrl=${encodeURIComponent(target)}`
  return (
    <AccountLoginForm
      callbackUrl={target}
      registerHref={registerHref}
      isDeleted={deleted === '1'}
    />
  )
}

'use client'

import Link from 'next/link'
import { StatusMessage } from '@/components/layout/status-message'
import { STOREFRONT_ROUTES } from '@/configs/navigation'
import { useI18n } from '@/i18n'

export function UnauthorizedMessage() {
  const { t } = useI18n()
  return (
    <StatusMessage
      title={t('my.unauthorized.title')}
      description={t('my.unauthorized.body')}
      actions={
        <>
          <Link href={STOREFRONT_ROUTES.staffLogin} className="btn btn-primary">
            {t('my.unauthorized.staff')}
          </Link>
          <Link href={STOREFRONT_ROUTES.home} className="btn btn-secondary">
            {t('my.unauthorized.shop')}
          </Link>
        </>
      }
    />
  )
}

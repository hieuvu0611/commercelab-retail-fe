'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { MAIN_CONTENT_ID } from '@/components/layout/skip-link'
import { StatusMessage } from '@/components/layout/status-message'
import { Wordmark } from '@/components/layout/wordmark'
import { STOREFRONT_ROUTES } from '@/configs/navigation'
import { useI18n } from '@/i18n'

interface ErrorPageProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  const { t } = useI18n()

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="shell-container flex min-h-dvh flex-col gap-12 py-6">
      <Wordmark href={STOREFRONT_ROUTES.home} />
      <main id={MAIN_CONTENT_ID}>
        <StatusMessage
          title={t('shop.error.title')}
          description={t('shop.error.description')}
          actions={
            <>
              <button type="button" onClick={reset} className="btn btn-primary">
                {t('shop.tryAgain')}
              </button>
              <Link href={STOREFRONT_ROUTES.home} className="btn btn-secondary">
                {t('shop.notFound.backToShop')}
              </Link>
            </>
          }
        />
      </main>
    </div>
  )
}

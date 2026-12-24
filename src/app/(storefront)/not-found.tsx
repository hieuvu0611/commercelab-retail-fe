import Link from 'next/link'
import { StatusMessage } from '@/components/layout/status-message'
import { STOREFRONT_ROUTES } from '@/configs/navigation'
import { TranslatedText } from '@/i18n'

export default function StorefrontNotFound() {
  return (
    <StatusMessage
      title={<TranslatedText id="shop.notFound.title" />}
      description={<TranslatedText id="shop.notFound.description" />}
      actions={
        <Link href={STOREFRONT_ROUTES.home} className="btn btn-primary">
          <TranslatedText id="shop.notFound.backToShop" />
        </Link>
      }
    />
  )
}

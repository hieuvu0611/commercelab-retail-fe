import Link from 'next/link'
import { StatusMessage } from '@/components/layout/status-message'
import { STOREFRONT_ROUTES } from '@/configs/navigation'

export default function StorefrontNotFound() {
  return (
    <StatusMessage
      title="Page not found"
      description="The address may be mistyped, or the page has moved."
      actions={
        <Link href={STOREFRONT_ROUTES.home} className="btn btn-primary">
          Back to the shop
        </Link>
      }
    />
  )
}

import Link from 'next/link'
import { StatusMessage } from '@/components/layout/status-message'
import { ADMIN_HOME } from '@/configs/navigation'
import { TranslatedText } from '@/i18n'

export default function AdminNotFound() {
  return (
    <StatusMessage
      title={<TranslatedText id="shop.notFound.title" />}
      description={<TranslatedText id="shop.notFound.adminDescription" />}
      actions={
        <Link href={ADMIN_HOME} className="btn btn-primary">
          <TranslatedText id="shop.notFound.backToOverview" />
        </Link>
      }
    />
  )
}

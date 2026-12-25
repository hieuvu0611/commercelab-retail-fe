import { Metadata } from 'next'
import { ReplenishmentAdmin } from '@/components/admin/replenishment-admin'

export const metadata: Metadata = {
  title: 'Replenishment | Backoffice',
}

export default function ReplenishmentPage() {
  return <ReplenishmentAdmin />
}

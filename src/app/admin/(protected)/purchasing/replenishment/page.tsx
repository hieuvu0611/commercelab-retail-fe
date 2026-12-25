import { Metadata } from 'next'
import { ReplenishmentAdmin } from '@/components/admin/replenishment-admin'

export const metadata: Metadata = {
  title: 'Replenishment | Backoffice',
}

interface PageProps {
  searchParams: Promise<{ warehouseId?: string; requestId?: string }>
}

export default async function ReplenishmentPage({ searchParams }: PageProps) {
  const { warehouseId, requestId } = await searchParams
  return <ReplenishmentAdmin linkedWarehouseId={warehouseId} linkedRequestId={requestId} />
}

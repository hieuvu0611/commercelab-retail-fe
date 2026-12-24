import type { Metadata } from 'next'
import { InventoryNav } from '@/components/admin/inventory-nav'
import { PageHeader } from '@/components/admin/page-header'
import { TransfersAdmin } from '@/components/admin/transfers-admin'
import { TranslatedText } from '@/i18n'

export const metadata: Metadata = {
  title: 'Inter-Warehouse Transfers | Inventory Operations',
}

export default function InventoryTransfersPage() {
  return (
    <section className="max-w-[70rem]">
      <div className="mb-4">
        <PageHeader title={<TranslatedText id="admin.trf.operations" />} />
      </div>
      <InventoryNav />
      <TransfersAdmin />
    </section>
  )
}

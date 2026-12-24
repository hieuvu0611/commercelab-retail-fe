import type { Metadata } from 'next'
import { InventoryAdmin } from '@/components/admin/inventory-admin'

export const metadata: Metadata = {
  title: 'Inventory — CommerceLab Retail',
}

export default function AdminInventoryPage() {
  return (
    <section className="max-w-[64rem]">
      <InventoryAdmin />
    </section>
  )
}

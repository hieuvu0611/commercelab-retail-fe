import type { Metadata } from 'next'
import { ShipmentsAdmin } from '@/components/admin/shipments-admin'

export const metadata: Metadata = {
  title: 'Shipments — CommerceLab Retail',
}

export default function AdminShipmentsPage() {
  return (
    <section className="max-w-[64rem]">
      <ShipmentsAdmin />
    </section>
  )
}

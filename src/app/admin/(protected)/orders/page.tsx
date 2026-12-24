import type { Metadata } from 'next'
import { OrdersAdmin } from '@/components/admin/orders-admin'

export const metadata: Metadata = {
  title: 'Orders — CommerceLab Retail',
}

export default function AdminOrdersPage() {
  return (
    <section className="max-w-[64rem]">
      <OrdersAdmin />
    </section>
  )
}

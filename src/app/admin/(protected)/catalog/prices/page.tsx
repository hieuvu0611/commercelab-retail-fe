import type { Metadata } from 'next'
import { PricesAdmin } from '@/components/admin/prices-admin'

export const metadata: Metadata = {
  title: 'Prices — CommerceLab Retail',
}

export default function AdminPricesPage() {
  return (
    <section className="max-w-[64rem]">
      <PricesAdmin />
    </section>
  )
}

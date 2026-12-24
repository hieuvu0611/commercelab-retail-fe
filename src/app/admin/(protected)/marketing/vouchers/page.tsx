import type { Metadata } from 'next'
import { VouchersAdmin } from '@/components/admin/vouchers-admin'

export const metadata: Metadata = {
  title: 'Voucher campaigns — CommerceLab Retail',
}

export default function AdminVouchersPage() {
  return (
    <section className="max-w-[64rem]">
      <VouchersAdmin />
    </section>
  )
}

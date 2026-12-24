import type { Metadata } from 'next'
import { ReturnsAdmin } from '@/components/admin/returns-admin'

export const metadata: Metadata = {
  title: 'Returns & RMA — CommerceLab Retail Admin',
}

export default function AdminReturnsPage() {
  return (
    <section className="max-w-[64rem]">
      <ReturnsAdmin />
    </section>
  )
}

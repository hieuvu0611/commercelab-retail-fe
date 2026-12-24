import type { Metadata } from 'next'
import { AuditLogAdmin } from '@/components/admin/audit-log-admin'

export const metadata: Metadata = {
  title: 'Audit log — CommerceLab Retail',
}

export default function AdminAuditLogPage() {
  return (
    <section className="max-w-[72rem]">
      <AuditLogAdmin />
    </section>
  )
}

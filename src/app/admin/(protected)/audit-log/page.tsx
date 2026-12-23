import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AUDIT_READER_ROLES } from '@/audit/audit-api'
import { AuditLogAdmin } from '@/components/admin/audit-log-admin'
import { StaffOnly } from '@/components/admin/staff-only'

export const metadata: Metadata = {
  title: 'Audit log — CommerceLab Retail',
}

export default function AdminAuditLogPage() {
  return (
    <section className="max-w-[72rem]">
      <h1 className="text-3xl">Audit log</h1>
      <p className="mt-2 max-w-[60ch] text-ink-2">
        Who did what, when and why, newest first. Emails and phone numbers are masked.
      </p>
      <StaffOnly role={AUDIT_READER_ROLES} what="see the audit log">
        <Suspense>
          <AuditLogAdmin />
        </Suspense>
      </StaffOnly>
    </section>
  )
}

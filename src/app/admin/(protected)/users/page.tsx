import type { Metadata } from 'next'
import { UsersAdmin } from '@/components/admin/users-admin'

export const metadata: Metadata = {
  title: 'Staff users — CommerceLab Retail',
}

export default function AdminUsersPage() {
  return (
    <section className="max-w-[64rem]">
      <UsersAdmin />
    </section>
  )
}

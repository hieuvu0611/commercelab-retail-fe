import type { Metadata } from 'next'
import { CategoriesAdmin } from '@/components/admin/categories-admin'

export const metadata: Metadata = {
  title: 'Categories — CommerceLab Retail',
}

export default function AdminCategoriesPage() {
  return (
    <section className="max-w-[64rem]">
      <CategoriesAdmin />
    </section>
  )
}

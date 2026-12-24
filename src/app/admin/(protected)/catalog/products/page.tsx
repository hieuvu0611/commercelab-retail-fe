import type { Metadata } from 'next'
import { ProductsAdmin } from '@/components/admin/products-admin'

export const metadata: Metadata = {
  title: 'Products — CommerceLab Retail',
}

export default function AdminProductsPage() {
  return (
    <section className="max-w-[64rem]">
      <ProductsAdmin />
    </section>
  )
}

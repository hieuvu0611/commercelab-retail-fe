import type { Metadata } from 'next'
import { CartView } from '@/components/cart/cart-view'

export const metadata: Metadata = {
  title: 'Your cart — CommerceLab Retail',
}

export default function CartPage() {
  return (
    <section className="border-t border-rule pt-6">
      <h1 className="text-3xl">Your cart</h1>
      <CartView />
    </section>
  )
}

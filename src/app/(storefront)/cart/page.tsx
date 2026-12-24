import type { Metadata } from 'next'
import { CartView } from '@/components/cart/cart-view'
import { TranslatedText } from '@/i18n'

export const metadata: Metadata = {
  title: 'Your cart — CommerceLab Retail',
}

export default function CartPage() {
  return (
    <section className="border-t border-rule pt-6">
      <h1 className="text-3xl">
        <TranslatedText id="shop.cart.title" />
      </h1>
      <CartView />
    </section>
  )
}

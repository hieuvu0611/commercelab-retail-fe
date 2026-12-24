import type { Metadata } from 'next'
import { CheckoutView } from '@/components/checkout/checkout-view'
import { TranslatedText } from '@/i18n'

export const metadata: Metadata = {
  title: 'Checkout — CommerceLab Retail',
}

export default function CheckoutPage() {
  return (
    <section className="border-t border-rule pt-6">
      <h1 className="text-3xl">
        <TranslatedText id="shop.checkout.title" />
      </h1>
      <CheckoutView />
    </section>
  )
}

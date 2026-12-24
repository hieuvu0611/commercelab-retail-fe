import type { Metadata } from 'next'
import { PaymentView } from '@/components/orders/payment-view'
import { TranslatedText } from '@/i18n'

export const metadata: Metadata = {
  title: 'Payment — CommerceLab Retail',
}

export default async function PaymentPage({
  params,
}: Readonly<{ params: Promise<{ orderId: string }> }>) {
  const { orderId } = await params
  return (
    <section className="border-t border-rule pt-6">
      <h1 className="text-3xl">
        <TranslatedText id="my.payment.title" />
      </h1>
      <PaymentView orderId={orderId} />
    </section>
  )
}

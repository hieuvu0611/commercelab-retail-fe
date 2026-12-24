'use client'

import Link from 'next/link'
import { formatVnd } from '@/catalog/money'
import { useCart } from '@/cart/cart-context'
import { STOREFRONT_ROUTES } from '@/configs/navigation'
import { useI18n } from '@/i18n'
import { CartLineItem } from './cart-line-item'
import { CartMessages } from './cart-messages'

/** The cart page: every line with quantity controls, the subtotal and a note about when prices are confirmed. */
export function CartView() {
  const { cart, isSignedIn, isLoading, setQuantity, removeItem } = useCart()
  const { t } = useI18n()

  if (isLoading)
    return (
      <p role="status" className="mt-8 text-ink-2">
        {t('cart.loading')}
      </p>
    )

  return (
    <div className="mt-6 max-w-[48rem]">
      <div className="flex flex-col gap-3">
        <CartMessages />
      </div>
      {cart.lines.length === 0 ? (
        <div className="mt-6 border-t border-rule-2 bg-paper-2 px-6 py-8">
          <p className="font-label text-lg text-ink">{t('shop.cart.emptyTitle')}</p>
          <p className="mt-2 text-ink-2">{t('shop.cart.emptyHint')}</p>
          <Link href="/" className="btn btn-primary mt-4">
            {t('shop.cart.continue')}
          </Link>
        </div>
      ) : (
        <>
          <ul aria-label={t('cart.itemsLabel')} className="border-t border-rule">
            {cart.lines.map((line) => (
              <CartLineItem
                key={line.skuId}
                line={line}
                onQuantityChange={(skuId, quantity) => void setQuantity(skuId, quantity)}
                onRemove={(skuId) => void removeItem(skuId)}
              />
            ))}
          </ul>
          <section aria-label={t('shop.cart.summary')} className="mt-6 flex flex-col items-end gap-2">
            <p className="font-label text-xl text-ink">
              {t('shop.cart.subtotalAmount', { amount: formatVnd(cart.subtotalVnd) })}
              <span className="ml-2 text-sm font-normal text-muted">
                {t(cart.itemCount === 1 ? 'shop.cart.itemOne' : 'shop.cart.itemMany', {
                  count: cart.itemCount,
                })}
              </span>
            </p>
            <p className="max-w-[48ch] text-right text-sm text-muted">
              {t('shop.cart.reserveNote')}
            </p>
            <Link
              href={
                isSignedIn
                  ? STOREFRONT_ROUTES.checkout
                  : `${STOREFRONT_ROUTES.login}?callbackUrl=${encodeURIComponent(STOREFRONT_ROUTES.checkout)}`
              }
              className="btn btn-primary mt-2"
            >
              {t(isSignedIn ? 'shop.cart.proceed' : 'shop.cart.signInToCheckout')}
            </Link>
            {!isSignedIn && (
              <p className="max-w-[48ch] text-right text-sm text-ink-2">
                <Link href={`${STOREFRONT_ROUTES.login}?callbackUrl=%2Fcart`} className="underline">
                  {t('header.signIn')}
                </Link>{' '}
                {t('shop.cart.signInNote')}
              </p>
            )}
          </section>
        </>
      )}
    </div>
  )
}

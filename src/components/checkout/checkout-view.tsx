'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ADDRESSES_KEY, listAddresses } from '@/addresses/address-api'
import { useCart } from '@/cart/cart-context'
import { createQuote } from '@/checkout/checkout-api'
import {
  describeQuoteChange,
  isQuoteExpired,
  secondsLeft,
} from '@/checkout/quote-state'
import { useNow } from '@/checkout/use-now'
import { forgetKey, keyForQuote } from '@/orders/idempotency'
import { placeOrderProblem, type PlaceOrderProblem } from '@/orders/order-state'
import { ORDERS_KEY, listOrders, placeOrder } from '@/orders/order-api'
import { ACTIVE_PROMOTIONS_KEY, listActivePromotions } from '@/vouchers/promotions-api'
import { formatVnd } from '@/catalog/money'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n, type MessageKey } from '@/i18n'
import { ApiError } from '@/services/api/api-error'
import type { Address, Quote } from '@/types/checkout'
import { AddressPicker } from './address-picker'
import { QuoteSummary } from './quote-summary'
import { VoucherBox, voucherMessageKey } from './voucher-box'

interface QuoteNotice {
  isExpired: boolean
  change: { key: MessageKey; from: number; to: number } | null
}

interface QuoteProblem {
  messageKey: MessageKey
  /** The customer has to fix the cart rather than retry. */
  needsCart: boolean
}

function problemFrom(error: unknown): QuoteProblem {
  const code = error instanceof ApiError ? error.code : ''
  if (code === 'CART_EMPTY') return { messageKey: 'shop.checkout.cartEmpty', needsCart: true }
  if (code === 'SKU_NOT_ORDERABLE')
    return {
      messageKey: 'shop.checkout.itemNotOrderable',
      needsCart: true,
    }
  return { messageKey: 'shop.checkout.priceFailed', needsCart: false }
}

/** Checkout review: address, voucher and a five-minute quote that has to be accepted again when anything changes. */
export function CheckoutView() {
  const queryClient = useQueryClient()
  const router = useRouter()
  const { t } = useI18n()
  const { cart, isLoading: isCartLoading, isSignedIn } = useCart()
  // Wait for the session: a request sent before the access token is known would be a 401 and end the session.
  const addresses = useQuery({
    queryKey: ADDRESSES_KEY,
    queryFn: listAddresses,
    staleTime: 0,
    enabled: isSignedIn,
  })
  const [chosenId, setChosenId] = useState<string | null>(null)
  const [voucher, setVoucher] = useState<string | null>(null)
  const [selectedCampaignIds, setSelectedCampaignIds] = useState<string[]>([])
  const [voucherRefusal, setVoucherRefusal] = useState<MessageKey>()
  const [quote, setQuote] = useState<Quote | null>(null)
  const [problem, setProblem] = useState<QuoteProblem | null>(null)
  const [isPricing, setIsPricing] = useState(false)
  const [acceptedId, setAcceptedId] = useState<string | null>(null)
  const [notice, setNotice] = useState<QuoteNotice | null>(null)
  const [isPlacing, setIsPlacing] = useState(false)
  const [orderProblem, setOrderProblem] = useState<PlaceOrderProblem | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<'PREPAID' | 'COD'>('PREPAID')
  const ticket = useRef(0)
  const latest = useRef({ quote: null as Quote | null, acceptedId: null as string | null })
  latest.current = { quote, acceptedId }

  const existingOrders = useQuery({
    queryKey: ORDERS_KEY,
    queryFn: () => listOrders({ page: 1, limit: 100 }),
    enabled: isSignedIn,
  })
  const activePromotions = useQuery({
    queryKey: ACTIVE_PROMOTIONS_KEY,
    queryFn: listActivePromotions,
    retry: false,
    enabled: isSignedIn,
  })

  const activeCodCount = useMemo(() => {
    if (!existingOrders.data?.items) return 0
    return existingOrders.data.items.filter(
      (o) =>
        o.paymentMethod === 'COD' &&
        o.paymentStatus === 'COD_PENDING' &&
        !['DELIVERED', 'CANCELLED', 'FAILED_CLOSED'].includes(o.status)
    ).length
  }, [existingOrders.data?.items])

  const codCeilingExceeded = quote !== null && quote.totalPayableVnd > 2_000_000
  const codVelocityExceeded = activeCodCount >= 2
  const isCodDisabled = codCeilingExceeded || codVelocityExceeded

  useEffect(() => {
    if (isCodDisabled && paymentMethod === 'COD') {
      setPaymentMethod('PREPAID')
    }
  }, [isCodDisabled, paymentMethod])

  const addressList = useMemo(() => addresses.data ?? [], [addresses.data])
  const addressId =
    addressList.find((address) => address.id === chosenId)?.id ??
    addressList.find((address) => address.isDefault)?.id ??
    addressList[0]?.id ??
    null
  const cartKey = cart.lines.map((line) => `${line.skuId}:${line.quantity}`).join(',')
  const isEmpty = !isCartLoading && cart.lines.length === 0
  const now = useNow(quote !== null)
  const remaining = quote ? secondsLeft(quote, now) : 0
  const isExpired = quote !== null && remaining === 0

  const requestQuote = useCallback(async () => {
    if (!addressId) return
    const mine = ++ticket.current
    setIsPricing(true)
    setProblem(null)
    try {
      const next = await createQuote({
        addressId,
        voucherCode: voucher ?? undefined,
        ...(selectedCampaignIds.length > 0 && { campaignIds: selectedCampaignIds }),
      })
      if (mine !== ticket.current) return
      const { quote: previous, acceptedId: accepted } = latest.current
      const change =
        previous && describeQuoteChange(previous, next)
          ? {
              key:
                previous.totalPayableVnd === next.totalPayableVnd
                  ? ('shop.checkout.linesChanged' as const)
                  : ('shop.checkout.totalChanged' as const),
              from: previous.totalPayableVnd,
              to: next.totalPayableVnd,
            }
          : null
      if (previous && isQuoteExpired(previous, Date.now())) {
        setNotice({ isExpired: true, change })
      } else if (previous && accepted === previous.quoteId && change) {
        setNotice({ isExpired: false, change })
      } else {
        setNotice(null)
      }
      setQuote(next)
      setAcceptedId(null)
    } catch (error) {
      if (mine !== ticket.current) return
      const code = error instanceof ApiError ? error.code : ''
      setQuote(null)
      if (code.startsWith('VOUCHER_')) {
        setVoucherRefusal(voucherMessageKey(code))
        setVoucher(null)
      } else if (code === 'ADDRESS_NOT_FOUND') {
        void queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY })
        setProblem({
          messageKey: 'shop.checkout.addressGone',
          needsCart: false,
        })
      } else {
        setProblem(problemFrom(error))
      }
    } finally {
      if (mine === ticket.current) setIsPricing(false)
    }
  }, [addressId, voucher, selectedCampaignIds, queryClient])

  /** The key belongs to the quote, so every retry of this quote replays one order instead of creating another. */
  async function submitOrder(accepted: Quote) {
    setIsPlacing(true)
    setOrderProblem(null)
    try {
      const order = await placeOrder(accepted.quoteId, keyForQuote(accepted.quoteId), paymentMethod)
      router.push(`/checkout/payment/${encodeURIComponent(order.orderId)}`)
    } catch (error) {
      setOrderProblem(placeOrderProblem(error))
      setIsPlacing(false)
    }
  }

  useEffect(() => {
    if (isCartLoading || !addressId || cart.lines.length === 0) return
    void requestQuote()
    // A new quote is priced whenever the address, the voucher or the cart lines change.
  }, [requestQuote, isCartLoading, addressId, cartKey, cart.lines.length])

  if (isCartLoading || addresses.isPending)
    return (
      <p role="status" className="mt-8 text-ink-2">
        {t('shop.checkout.loading')}
      </p>
    )
  if (isEmpty)
    return (
      <div className="mt-6 max-w-[40rem] border-t border-rule-2 bg-paper-2 px-6 py-8">
        <p className="font-label text-lg text-ink">{t('shop.cart.emptyTitle')}</p>
        <p className="mt-2 text-ink-2">{t('shop.checkout.emptyHint')}</p>
        <Link href="/" className="btn btn-primary mt-4">
          {t('shop.cart.continue')}
        </Link>
      </div>
    )
  if (addresses.isError)
    return (
      <div className="mt-6">
        <FormAlert message={t('shop.checkout.addressLoadFailed')} />
      </div>
    )

  const isAccepted = quote !== null && acceptedId === quote.quoteId && !isExpired
  const changeText =
    notice?.change &&
    t(notice.change.key, {
      from: formatVnd(notice.change.from),
      to: formatVnd(notice.change.to),
    })
  const noticeText =
    notice &&
    t(notice.isExpired ? 'shop.checkout.expiredRefreshed' : 'shop.checkout.acceptAgain', {
      change: changeText ?? t('shop.checkout.nothingChanged'),
    })

  return (
    <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex flex-col gap-10">
        <AddressPicker
          addresses={addressList}
          selectedId={addressId}
          onSelect={setChosenId}
          onCreated={(created: Address) => {
            setChosenId(created.id)
            void queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY })
          }}
        />
        <VoucherBox
          applied={voucher}
          externalMessage={voucherRefusal && t(voucherRefusal)}
          onApply={(code) => {
            setVoucherRefusal(undefined)
            setVoucher(code)
          }}
          onRemove={() => {
            setVoucherRefusal(undefined)
            setVoucher(null)
          }}
        />
        {activePromotions.data && activePromotions.data.length > 0 && (
          <section
            aria-labelledby="promo-campaigns-heading"
            className="flex flex-col gap-2 rounded border border-rule-2 bg-paper-2 p-4 text-sm"
          >
            <h2 id="promo-campaigns-heading" className="font-label text-base text-ink">
              {t('shop.checkout.campaigns')}
            </h2>
            <ul className="flex flex-col gap-2">
              {activePromotions.data.map((camp) => {
                const checked = camp.autoApply || selectedCampaignIds.includes(camp.campaignId)
                return (
                  <li key={camp.campaignId} className="flex items-start justify-between gap-3">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={camp.autoApply}
                        onChange={(e) => {
                          setSelectedCampaignIds((prev) =>
                            e.target.checked
                              ? [...prev, camp.campaignId]
                              : prev.filter((id) => id !== camp.campaignId)
                          )
                        }}
                        className="mt-1"
                      />
                      <div>
                        <span className="font-label text-ink">
                          {camp.code} · {camp.name}
                        </span>
                        <p className="text-xs text-muted">
                          {camp.discountType === 'PERCENT'
                            ? t('shop.checkout.percentOff', { value: camp.discountValue })
                            : t('shop.checkout.amountOff', {
                                amount: formatVnd(camp.discountValue),
                              })}
                          {camp.minOrderVnd > 0
                            ? ` · ${t('shop.checkout.minOrder', { amount: formatVnd(camp.minOrderVnd) })}`
                            : ''}
                          {camp.autoApply ? ` · ${t('shop.checkout.autoApplied')}` : ''}
                          {` · ${t(camp.stackable ? 'shop.checkout.stackable' : 'shop.checkout.exclusive')}`}
                        </p>
                      </div>
                    </label>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
        <fieldset className="flex flex-col gap-3 rounded border border-rule-2 bg-paper-2 p-4">
          <legend className="font-label text-base text-ink">{t('checkout.paymentMethod')}</legend>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="radio"
              name="paymentMethod"
              value="PREPAID"
              checked={paymentMethod === 'PREPAID'}
              onChange={() => setPaymentMethod('PREPAID')}
              className="mt-1"
            />
            <div>
              <p className="font-medium text-ink">{t('checkout.prepaid')}</p>
              <p className="text-sm text-ink-2">{t('checkout.prepaidHint')}</p>
            </div>
          </label>

          <label className={`flex items-start gap-3 ${isCodDisabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}>
            <input
              type="radio"
              name="paymentMethod"
              value="COD"
              checked={paymentMethod === 'COD'}
              disabled={isCodDisabled}
              onChange={() => setPaymentMethod('COD')}
              className="mt-1"
            />
            <div>
              <p className="font-medium text-ink">{t('checkout.cod')}</p>
              <p className="text-sm text-ink-2">{t('checkout.codHint')}</p>
              {codCeilingExceeded && (
                <p className="mt-1 text-xs text-error font-medium" role="alert">
                  {t('checkout.codLimit')}
                </p>
              )}
              {codVelocityExceeded && (
                <p className="mt-1 text-xs text-error font-medium" role="alert">
                  {t('shop.checkout.codVelocity', { count: activeCodCount })}
                </p>
              )}
            </div>
          </label>
        </fieldset>
        <p className="text-sm text-muted">
          <Link href="/cart" className="underline">
            {t('shop.checkout.editCart')}
          </Link>
          {t('shop.checkout.reserveNote')}
        </p>
      </div>

      <div className="flex flex-col gap-4" aria-busy={isPricing}>
        {noticeText && (
          <p role="alert" className="border-l-4 border-error bg-paper-2 px-4 py-3 text-sm text-ink">
            {noticeText}
          </p>
        )}
        {problem && (
          <div>
            <FormAlert message={t(problem.messageKey)} />
            {problem.needsCart ? (
              <Link href="/cart" className="btn btn-secondary mt-3">
                {t('shop.checkout.backToCart')}
              </Link>
            ) : (
              addressId && (
                <button
                  type="button"
                  onClick={() => void requestQuote()}
                  className="btn btn-secondary mt-3"
                >
                  {t('shop.tryAgain')}
                </button>
              )
            )}
          </div>
        )}
        {!addressId && !problem && (
          <p className="text-ink-2">{t('shop.checkout.needAddress')}</p>
        )}
        {quote && <QuoteSummary quote={quote} secondsLeft={remaining} />}
        {quote && isExpired && (
          <div>
            <p
              role="alert"
              className="border-l-4 border-error bg-paper-2 px-4 py-3 text-sm text-ink"
            >
              {t('shop.checkout.expiredNotice')}
            </p>
            <button
              type="button"
              disabled={isPricing}
              onClick={() => void requestQuote()}
              className="btn btn-primary mt-3 w-full"
            >
              {t(isPricing ? 'shop.checkout.gettingQuote' : 'shop.checkout.getQuote')}
            </button>
          </div>
        )}
        {quote && !isExpired && !isAccepted && (
          <button
            type="button"
            disabled={isPricing}
            onClick={() => setAcceptedId(quote.quoteId)}
            className="btn btn-primary w-full"
          >
            {t('shop.checkout.acceptQuote')}
          </button>
        )}
        {isAccepted && quote && (
          <div className="flex flex-col gap-3">
            <p
              role="status"
              className="border-l-4 border-success bg-paper-2 px-4 py-3 text-sm text-ink"
            >
              {t(paymentMethod === 'COD' ? 'checkout.acceptedCod' : 'checkout.acceptedPrepaid')}
            </p>
            {orderProblem && (
              <FormAlert
                message={
                  orderProblem.messageKey ? t(orderProblem.messageKey) : orderProblem.message
                }
              />
            )}
            {orderProblem?.kind === 'new-quote' ? (
              <button
                type="button"
                onClick={() => {
                  forgetKey(quote.quoteId)
                  setOrderProblem(null)
                  void requestQuote()
                }}
                className="btn btn-primary w-full"
              >
                {t('shop.checkout.getQuote')}
              </button>
            ) : orderProblem?.kind === 'cart' ? (
              <Link href="/cart" className="btn btn-secondary">
                {t('shop.checkout.backToCart')}
              </Link>
            ) : (
              <button
                type="button"
                disabled={isPlacing}
                onClick={() => void submitOrder(quote)}
                className="btn btn-primary w-full"
              >
                {t(
                  isPlacing
                    ? 'shop.checkout.placing'
                    : orderProblem
                      ? 'shop.tryAgain'
                      : 'shop.checkout.placeOrder'
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

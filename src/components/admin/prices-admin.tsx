'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { getPriceHistory, listSkuPrices, setSkuPrice } from '@/catalog/admin-prices-api'
import { formatVnd } from '@/catalog/money'
import { FormAlert } from '@/components/auth/form-alert'
import { TextField } from '@/components/forms/text-field'
import { useI18n, type Locale } from '@/i18n'
import { ApiError } from '@/services/api/api-error'
import type { SkuPriceRow } from '@/types/catalog'
import { AdminPanel } from './admin-panel'
import { catalogFailureMessage } from './catalog-errors'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'

const PAGE_SIZE = 15
const QUERY_KEY = ['admin-prices']

type Panel = { kind: 'set' | 'history'; row: SkuPriceRow }

/**
 * Whole dong typed as 310000 or with thousands separators (310.000, 310,000, 310 000). Anything else, such as
 * 12.5, becomes NaN so the server explains the rule instead of the amount being silently misread.
 */
export function parseVnd(text: string): number {
  const value = text.trim()
  return /^\d+$/.test(value) || /^\d{1,3}([.,\s]\d{3})+$/.test(value)
    ? Number(value.replace(/[.,\s]/g, ''))
    : Number.NaN
}

const describeVariant = (row: SkuPriceRow) => Object.values(row.attributes).join(' / ')
const todayIso = () => new Date().toISOString().slice(0, 10)
const formatDay = (isoDate: string, locale: Locale) =>
  locale === 'vi' ? new Date(isoDate).toLocaleDateString('vi-VN', { timeZone: 'UTC' }) : isoDate

export function PricesAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role="MARKETING" what={t('admin.catalog.prices.what')}>
      <PriceList />
    </StaffOnly>
  )
}

function SetPricePanel({
  row,
  onDone,
  onCancel,
}: {
  row: SkuPriceRow
  onDone: () => void
  onCancel: () => void
}) {
  const { t } = useI18n()
  const [price, setPrice] = useState('')
  const [from, setFrom] = useState(todayIso())
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState<string>()

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setFormError(undefined)
    const amount = parseVnd(price)
    try {
      await setSkuPrice(row.skuId, { unitPriceVnd: amount, effectiveFrom: from })
      onDone()
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0)
        setErrors({ ...error.fieldErrors })
      else setFormError(catalogFailureMessage(error, t))
      setBusy(false)
    }
  }

  return (
    <AdminPanel title={t('admin.catalog.prices.setFor', { sku: row.skuId })} onCancel={onCancel}>
      <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-5" aria-busy={busy}>
        <FormAlert message={formError} />
        <p className="text-sm text-ink-2">
          {t('admin.catalog.prices.current', {
            variant: describeVariant(row),
            price:
              row.unitPriceVnd === null
                ? t('admin.catalog.prices.currentNotSet')
                : formatVnd(row.unitPriceVnd),
          })}
        </p>
        <TextField
          label={t('admin.catalog.prices.newPrice')}
          inputMode="numeric"
          autoFocus
          value={price}
          hint={t('admin.catalog.prices.newPriceHint')}
          error={errors.unitPriceVnd?.[0]}
          onChange={(e) => setPrice(e.target.value)}
        />
        <TextField
          label={t('admin.catalog.prices.effectiveFrom')}
          type="date"
          value={from}
          error={errors.effectiveFrom?.[0]}
          onChange={(e) => setFrom(e.target.value)}
        />
        <button type="submit" disabled={busy} className="btn btn-primary self-start">
          {busy ? t('admin.catalog.saving') : t('admin.catalog.prices.savePrice')}
        </button>
      </form>
    </AdminPanel>
  )
}

function HistoryPanel({ row, onCancel }: { row: SkuPriceRow; onCancel: () => void }) {
  const { t, locale } = useI18n()
  const history = useQuery({
    queryKey: ['admin-price-history', row.skuId],
    queryFn: () => getPriceHistory(row.skuId),
  })
  return (
    <AdminPanel title={t('admin.catalog.prices.historyTitle', { sku: row.skuId })} onCancel={onCancel}>
      <div className="mt-4">
        {history.isError ? (
          <FormAlert message={t('admin.catalog.prices.historyError')} />
        ) : !history.data ? (
          <p role="status" className="text-ink-2">
            {t('admin.catalog.prices.historyLoading')}
          </p>
        ) : history.data.length === 0 ? (
          <p className="text-ink-2">{t('admin.catalog.prices.historyEmpty')}</p>
        ) : (
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">{t('admin.catalog.prices.historyCaption')}</caption>
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                <th scope="col" className="font-label py-2 pr-3">
                  {t('admin.catalog.prices.price')}
                </th>
                <th scope="col" className="font-label py-2 pr-3">
                  {t('admin.catalog.prices.from')}
                </th>
                <th scope="col" className="font-label py-2">
                  {t('admin.catalog.prices.until')}
                </th>
              </tr>
            </thead>
            <tbody>
              {[...history.data].reverse().map((entry) => (
                <tr key={entry.effectiveFrom} className="border-b border-rule">
                  <td className="py-2 pr-3">{formatVnd(entry.unitPriceVnd)}</td>
                  <td className="py-2 pr-3">{formatDay(entry.effectiveFrom, locale)}</td>
                  <td className="py-2">
                    {entry.effectiveTo
                      ? formatDay(entry.effectiveTo, locale)
                      : t('admin.catalog.prices.untilCurrent')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminPanel>
  )
}

function PriceList() {
  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [notice, setNotice] = useState<string>()
  const prices = useQuery({
    queryKey: [...QUERY_KEY, { q, page }],
    queryFn: () => listSkuPrices({ q, page, limit: PAGE_SIZE }),
    placeholderData: (previous) => previous,
  })

  return (
    <div>
      <PageHeader
        title={t('admin.catalog.prices.title')}
        intro={t('admin.catalog.prices.intro')}
      />
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          setQ(search.trim())
          setPage(1)
        }}
        className="mt-6 flex flex-wrap items-end gap-3"
      >
        <div className="w-64">
          <TextField
            label={t('admin.catalog.prices.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-secondary">
          {t('admin.catalog.search')}
        </button>
      </form>

      {notice && (
        <p
          role="status"
          className="mt-4 max-w-[40rem] border-l-4 border-success bg-paper-2 px-4 py-3 text-sm text-ink"
        >
          {notice}
        </p>
      )}

      {panel?.kind === 'set' && (
        <SetPricePanel
          key={panel.row.skuId}
          row={panel.row}
          onCancel={() => setPanel(null)}
          onDone={() => {
            setNotice(t('admin.catalog.prices.saved', { sku: panel.row.skuId }))
            setPanel(null)
            void queryClient.invalidateQueries({ queryKey: QUERY_KEY })
            void queryClient.invalidateQueries({
              queryKey: ['admin-price-history', panel.row.skuId],
            })
          }}
        />
      )}
      {panel?.kind === 'history' && (
        <HistoryPanel key={panel.row.skuId} row={panel.row} onCancel={() => setPanel(null)} />
      )}

      <div className="relative mt-8 overflow-x-auto">
        {prices.isError ? (
          <FormAlert message={t('admin.catalog.prices.loadError')} />
        ) : !prices.data ? (
          <p role="status" className="text-ink-2">
            {t('admin.catalog.prices.loading')}
          </p>
        ) : prices.data.items.length === 0 ? (
          <p className="text-ink-2">{t('admin.catalog.prices.empty')}</p>
        ) : (
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
            <caption className="sr-only">{t('admin.catalog.prices.caption')}</caption>
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                <th scope="col" className="font-label py-3 pr-4">
                  {t('admin.catalog.prices.sku')}
                </th>
                <th scope="col" className="font-label py-3 pr-4">
                  {t('admin.catalog.prices.product')}
                </th>
                <th scope="col" className="font-label py-3 pr-4">
                  {t('admin.catalog.priceInclVat')}
                </th>
                <th scope="col" className="font-label py-3 pr-4">
                  {t('admin.catalog.prices.since')}
                </th>
                <th scope="col" className="py-3">
                  <span className="sr-only">{t('admin.catalog.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {prices.data.items.map((row) => (
                <tr key={row.skuId} className="border-b border-rule align-top">
                  <th scope="row" className="py-3 pr-4 font-normal text-ink">
                    {row.skuId}
                  </th>
                  <td className="py-3 pr-4">
                    {row.productName}
                    <span className="block text-muted">{describeVariant(row)}</span>
                  </td>
                  <td className="py-3 pr-4">
                    {row.unitPriceVnd === null
                      ? t('admin.catalog.notSet')
                      : formatVnd(row.unitPriceVnd)}
                  </td>
                  <td className="py-3 pr-4">
                    {row.effectiveFrom ? formatDay(row.effectiveFrom, locale) : '—'}
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        aria-label={t('admin.catalog.prices.setFor', { sku: row.skuId })}
                        onClick={() => {
                          setNotice(undefined)
                          setPanel({ kind: 'set', row })
                        }}
                        className="btn-row"
                      >
                        {t('admin.catalog.prices.setPrice')}
                      </button>
                      <button
                        type="button"
                        aria-label={t('admin.catalog.prices.historyOf', { sku: row.skuId })}
                        onClick={() => {
                          setNotice(undefined)
                          setPanel({ kind: 'history', row })
                        }}
                        className="btn-row"
                      >
                        {t('admin.catalog.prices.history')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {prices.data && prices.data.pageCount > 1 && (
        <nav aria-label={t('admin.pager.label')} className="mt-4 flex items-center gap-4 text-sm">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page <= 1}
            onClick={() => setPage((c) => c - 1)}
          >
            {t('admin.pager.previous')}
          </button>
          <span>
            {t('admin.pager.position', { page, pageCount: prices.data.pageCount })}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page >= prices.data.pageCount}
            onClick={() => setPage((c) => c + 1)}
          >
            {t('admin.pager.next')}
          </button>
        </nav>
      )}
    </div>
  )
}

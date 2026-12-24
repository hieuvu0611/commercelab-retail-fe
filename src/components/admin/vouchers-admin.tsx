'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { FormAlert } from '@/components/auth/form-alert'
import { ConfirmDialog } from '@/components/commons/confirm-dialog'
import { TextField } from '@/components/forms/text-field'
import { DEFAULT_LOCALE, translate, useI18n, type Locale, type MessageKey } from '@/i18n'
import {
  VOUCHERS_KEY,
  createCampaign,
  listCampaigns,
  updateCampaign,
} from '@/vouchers/admin-vouchers-api'
import type { CampaignStatus, VoucherCampaign, VoucherCampaignInput } from '@/types/voucher'
import { AdminPanel } from './admin-panel'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'
import { StatusBadge } from './status-badge'
import { VoucherForm } from './voucher-form'

const PAGE_SIZE = 15

type Panel = { kind: 'new' } | { kind: 'edit'; campaign: VoucherCampaign }

const DATE_LOCALES: Record<Locale, string> = { en: 'en-GB', vi: 'vi-VN' }

const HEADINGS: MessageKey[] = [
  'admin.catalog.vouchers.code',
  'admin.catalog.vouchers.discount',
  'admin.catalog.vouchers.window',
  'admin.catalog.vouchers.available',
  'admin.catalog.vouchers.reserved',
  'admin.catalog.vouchers.used',
  'admin.catalog.status',
]

export function formatWindow(
  campaign: Pick<VoucherCampaign, 'startsAt' | 'endsAt'>,
  locale: Locale = DEFAULT_LOCALE
): string {
  const { startsAt, endsAt } = campaign
  const dateFormat = new Intl.DateTimeFormat(DATE_LOCALES[locale], {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const start = startsAt ? dateFormat.format(new Date(startsAt)) : ''
  const end = endsAt ? dateFormat.format(new Date(endsAt)) : ''
  if (start && end) return translate(locale, 'admin.catalog.vouchers.windowRange', { start, end })
  if (start) return translate(locale, 'admin.catalog.vouchers.windowNoEnd', { start })
  if (end) return translate(locale, 'admin.catalog.vouchers.windowFromNow', { end })
  return translate(locale, 'admin.catalog.vouchers.alwaysOpen')
}

const toInput = (campaign: VoucherCampaign, status: CampaignStatus): VoucherCampaignInput => ({
  code: campaign.code,
  name: campaign.name,
  discountPct: campaign.discountPct,
  totalQuota: campaign.totalQuota,
  perCustomerLimit: campaign.perCustomerLimit,
  startsAt: campaign.startsAt,
  endsAt: campaign.endsAt,
  status,
})

export function VouchersAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role="MARKETING" what={t('admin.catalog.vouchers.what')}>
      <VoucherList />
    </StaffOnly>
  )
}

function VoucherList() {
  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<CampaignStatus | ''>('')
  const [page, setPage] = useState(1)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [deactivating, setDeactivating] = useState<VoucherCampaign | null>(null)
  const [isBusy, setIsBusy] = useState(false)
  const [notice, setNotice] = useState<string>()
  const [error, setError] = useState<string>()
  const campaigns = useQuery({
    queryKey: [...VOUCHERS_KEY, { q, status, page }],
    queryFn: () => listCampaigns({ q, status, page, limit: PAGE_SIZE }),
    placeholderData: (previous) => previous,
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey: VOUCHERS_KEY })

  async function save(input: VoucherCampaignInput) {
    if (panel?.kind === 'edit') await updateCampaign(input)
    else await createCampaign(input)
    setNotice(
      t(
        panel?.kind === 'edit'
          ? 'admin.catalog.vouchers.updated'
          : 'admin.catalog.vouchers.created',
        { code: input.code }
      )
    )
    setError(undefined)
    setPanel(null)
    await refresh()
  }

  async function changeStatus(campaign: VoucherCampaign, next: CampaignStatus) {
    setIsBusy(true)
    setNotice(undefined)
    setError(undefined)
    try {
      await updateCampaign(toInput(campaign, next))
      setNotice(
        t(
          next === 'PAUSED'
            ? 'admin.catalog.vouchers.deactivated'
            : 'admin.catalog.vouchers.reactivated',
          { code: campaign.code }
        )
      )
      await refresh()
    } catch {
      setError(t('admin.catalog.vouchers.changeError', { code: campaign.code }))
    } finally {
      setIsBusy(false)
      setDeactivating(null)
    }
  }

  return (
    <div>
      <PageHeader
        title={t('admin.catalog.vouchers.title')}
        intro={t('admin.catalog.vouchers.intro')}
        actions={
          <button
            type="button"
            onClick={() => {
              setNotice(undefined)
              setPanel({ kind: 'new' })
            }}
            className="btn btn-primary"
          >
            {t('admin.catalog.vouchers.new')}
          </button>
        }
      />
      <div className="mt-6 flex flex-wrap items-end gap-3">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            setQ(search.trim())
            setPage(1)
          }}
          className="flex items-end gap-2"
        >
          <div className="w-64">
            <TextField
              label={t('admin.catalog.vouchers.search')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-secondary">
            {t('admin.catalog.search')}
          </button>
        </form>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="voucher-status" className="font-label text-sm text-ink">
            {t('admin.catalog.status')}
          </label>
          <select
            id="voucher-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as CampaignStatus | '')
              setPage(1)
            }}
            className="h-11 rounded-control border border-rule-2 bg-paper px-3 text-ink"
          >
            <option value="">{t('admin.catalog.all')}</option>
            <option value="ACTIVE">{t('admin.catalog.active')}</option>
            <option value="PAUSED">{t('admin.catalog.inactive')}</option>
          </select>
        </div>
      </div>

      <div className="mt-4 max-w-[40rem] flex flex-col gap-3">
        <FormAlert message={error} />
        {notice && (
          <p
            role="status"
            className="border-l-4 border-success bg-paper-2 px-4 py-3 text-sm text-ink"
          >
            {notice}
          </p>
        )}
      </div>

      {panel && (
        <AdminPanel
          title={
            panel.kind === 'new'
              ? t('admin.catalog.vouchers.newTitle')
              : t('admin.catalog.vouchers.editTitle', { code: panel.campaign.code })
          }
          onCancel={() => setPanel(null)}
        >
          <VoucherForm
            key={panel.kind === 'edit' ? panel.campaign.code : 'new'}
            campaign={panel.kind === 'edit' ? panel.campaign : undefined}
            onSubmit={save}
            onCancel={() => setPanel(null)}
          />
        </AdminPanel>
      )}

      <div className="relative mt-8 overflow-x-auto">
        {campaigns.isError ? (
          <FormAlert message={t('admin.catalog.vouchers.loadError')} />
        ) : !campaigns.data ? (
          <p role="status" className="text-ink-2">
            {t('admin.catalog.vouchers.loading')}
          </p>
        ) : campaigns.data.items.length === 0 ? (
          <p className="text-ink-2">{t('admin.catalog.vouchers.empty')}</p>
        ) : (
          <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
            <caption className="sr-only">{t('admin.catalog.vouchers.caption')}</caption>
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                {HEADINGS.map((heading) => (
                  <th key={heading} scope="col" className="font-label py-3 pr-4">
                    {t(heading)}
                  </th>
                ))}
                <th scope="col" className="py-3">
                  <span className="sr-only">{t('admin.catalog.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {campaigns.data.items.map((campaign) => (
                <tr key={campaign.code} className="border-b border-rule align-top">
                  <th scope="row" className="py-3 pr-4 font-normal text-ink">
                    {campaign.code}
                    <span className="block text-muted">{campaign.name}</span>
                  </th>
                  <td className="py-3 pr-4">{campaign.discountPct}%</td>
                  <td className="py-3 pr-4">{formatWindow(campaign, locale)}</td>
                  <td className="py-3 pr-4">
                    {t('admin.catalog.vouchers.availableOf', {
                      available: campaign.availableQuota.toLocaleString(DATE_LOCALES[locale]),
                      total: campaign.totalQuota.toLocaleString(DATE_LOCALES[locale]),
                    })}
                  </td>
                  <td className="py-3 pr-4">
                    {campaign.reservedQuota.toLocaleString(DATE_LOCALES[locale])}
                  </td>
                  <td className="py-3 pr-4">
                    {campaign.consumedQuota.toLocaleString(DATE_LOCALES[locale])}
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge tone={campaign.status === 'ACTIVE' ? 'success' : 'neutral'}>
                      {campaign.status === 'ACTIVE'
                        ? t('admin.catalog.active')
                        : t('admin.catalog.inactive')}
                    </StatusBadge>
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        aria-label={t('admin.catalog.vouchers.editCode', { code: campaign.code })}
                        onClick={() => {
                          setNotice(undefined)
                          setPanel({ kind: 'edit', campaign })
                        }}
                        className="btn-row"
                      >
                        {t('admin.catalog.edit')}
                      </button>
                      {campaign.status === 'ACTIVE' ? (
                        <button
                          type="button"
                          aria-label={t('admin.catalog.vouchers.deactivateCode', {
                            code: campaign.code,
                          })}
                          onClick={() => setDeactivating(campaign)}
                          className="btn-row"
                        >
                          {t('admin.catalog.deactivate')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-label={t('admin.catalog.vouchers.activateCode', { code: campaign.code })}
                          disabled={isBusy}
                          onClick={() => void changeStatus(campaign, 'ACTIVE')}
                          className="btn-row"
                        >
                          {t('admin.catalog.activate')}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {campaigns.data && campaigns.data.pageCount > 1 && (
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
            {t('admin.pager.position', { page, pageCount: campaigns.data.pageCount })}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page >= campaigns.data.pageCount}
            onClick={() => setPage((c) => c + 1)}
          >
            {t('admin.pager.next')}
          </button>
        </nav>
      )}

      {deactivating && (
        <ConfirmDialog
          title={t('admin.catalog.vouchers.confirmTitle', { code: deactivating.code })}
          confirmLabel={t('admin.catalog.vouchers.confirm')}
          cancelLabel={t('admin.panel.cancel')}
          isBusy={isBusy}
          onConfirm={() => void changeStatus(deactivating, 'PAUSED')}
          onCancel={() => !isBusy && setDeactivating(null)}
        >
          <p>{t('admin.catalog.vouchers.confirmBody')}</p>
        </ConfirmDialog>
      )}
    </div>
  )
}

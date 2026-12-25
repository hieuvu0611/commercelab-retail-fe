'use client'

import { MARKETING_ROLES } from '@/configs/admin-access'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { formatVnd } from '@/catalog/money'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n, type MessageKey } from '@/i18n'
import { AdminPanel } from './admin-panel'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'
import { StatusBadge } from './status-badge'
import {
  PROMOTIONS_KEY,
  createPromotionCampaign,
  listAdminPromotions,
  updatePromotionCampaign,
  type PromotionCampaign,
  type PromotionCampaignInput,
  type PromoStatus,
} from '@/vouchers/promotions-api'
import { apiErrorMessage } from '@/services/api/error-message'

function toDateTimeLocalInput(iso?: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

function fromDateTimeLocalInput(val?: string | null): string | null {
  if (!val?.trim()) return null
  const d = new Date(val)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

const EMPTY_FORM: PromotionCampaignInput = {
  code: '',
  name: '',
  discountType: 'PERCENT',
  discountValue: 10,
  maxDiscountVnd: 100000,
  minOrderVnd: 200000,
  eligibleCategoryIds: [],
  eligibleSkuIds: [],
  customerSegment: 'ALL',
  autoApply: false,
  stackable: true,
  priority: 20,
  totalQuota: 100,
  budgetVnd: 10000000,
  perCustomerLimit: 1,
  status: 'ACTIVE',
}

const STATUS_KEYS: Record<PromoStatus, MessageKey> = {
  ACTIVE: 'admin.catalog.promotions.status.ACTIVE',
  PAUSED: 'admin.catalog.promotions.status.PAUSED',
}

const SEGMENT_KEYS: Record<PromotionCampaign['customerSegment'], MessageKey> = {
  ALL: 'admin.catalog.promotions.segment.ALL',
  NEW_CUSTOMER: 'admin.catalog.promotions.segment.NEW_CUSTOMER',
  VIP: 'admin.catalog.promotions.segment.VIP',
}

export function CampaignsAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role={[...MARKETING_ROLES]} what={t('admin.catalog.promotions.what')}>
      <CampaignList />
    </StaffOnly>
  )
}

function CampaignList() {
  const { t, locale } = useI18n()
  const formatCount = (value: number) => value.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US')
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState<PromoStatus | ''>('')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<PromotionCampaignInput>(EMPTY_FORM)
  const [categoryText, setCategoryText] = useState('')
  const [skuText, setSkuText] = useState('')
  const [notice, setNotice] = useState<string>()
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  const campaigns = useQuery({
    queryKey: [...PROMOTIONS_KEY, statusFilter, search],
    queryFn: () => listAdminPromotions({ status: statusFilter, q: search }),
  })

  function openCreate() {
    setEditingId(null)
    setForm({ ...EMPTY_FORM, startsAt: '', endsAt: '' })
    setCategoryText('')
    setSkuText('')
    setShowForm(true)
    setError(undefined)
  }

  function openEdit(c: PromotionCampaign) {
    setEditingId(c.campaignId)
    setForm({
      code: c.code,
      name: c.name,
      discountType: c.discountType,
      discountValue: c.discountValue,
      maxDiscountVnd: c.maxDiscountVnd,
      minOrderVnd: c.minOrderVnd,
      eligibleCategoryIds: c.eligibleCategoryIds,
      eligibleSkuIds: c.eligibleSkuIds,
      customerSegment: c.customerSegment,
      autoApply: c.autoApply,
      stackable: c.stackable,
      priority: c.priority,
      totalQuota: c.totalQuota,
      budgetVnd: c.budgetVnd,
      perCustomerLimit: c.perCustomerLimit,
      startsAt: toDateTimeLocalInput(c.startsAt),
      endsAt: toDateTimeLocalInput(c.endsAt),
      status: c.status,
    })
    setCategoryText((c.eligibleCategoryIds ?? []).join(', '))
    setSkuText((c.eligibleSkuIds ?? []).join(', '))
    setShowForm(true)
    setError(undefined)
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(undefined)
    setNotice(undefined)
    try {
      const payload: PromotionCampaignInput = {
        ...form,
        eligibleCategoryIds: categoryText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        eligibleSkuIds: skuText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        startsAt: fromDateTimeLocalInput(form.startsAt),
        endsAt: fromDateTimeLocalInput(form.endsAt),
      }
      if (editingId) {
        await updatePromotionCampaign(editingId, payload)
        setNotice(t('admin.catalog.promotions.updated', { code: form.code }))
      } else {
        await createPromotionCampaign(payload)
        setNotice(t('admin.catalog.promotions.created', { code: payload.code.toUpperCase() }))
      }
      setShowForm(false)
      setEditingId(null)
      await queryClient.invalidateQueries({ queryKey: PROMOTIONS_KEY })
    } catch (err) {
      setError(apiErrorMessage(err, t, 'admin.catalog.promotions.saveError'))
    } finally {
      setBusy(false)
    }
  }

  async function toggleStatus(c: PromotionCampaign) {
    setBusy(true)
    setError(undefined)
    setNotice(undefined)
    try {
      const nextStatus: PromoStatus = c.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE'
      await updatePromotionCampaign(c.campaignId, {
        code: c.code,
        name: c.name,
        discountType: c.discountType,
        discountValue: c.discountValue,
        maxDiscountVnd: c.maxDiscountVnd,
        minOrderVnd: c.minOrderVnd,
        eligibleCategoryIds: c.eligibleCategoryIds,
        eligibleSkuIds: c.eligibleSkuIds,
        customerSegment: c.customerSegment,
        autoApply: c.autoApply,
        stackable: c.stackable,
        priority: c.priority,
        totalQuota: c.totalQuota,
        budgetVnd: c.budgetVnd,
        perCustomerLimit: c.perCustomerLimit,
        startsAt: c.startsAt,
        endsAt: c.endsAt,
        status: nextStatus,
      })
      setNotice(
        t('admin.catalog.promotions.statusChanged', {
          code: c.code,
          status: t(STATUS_KEYS[nextStatus]),
        })
      )
      await queryClient.invalidateQueries({ queryKey: PROMOTIONS_KEY })
    } catch (err) {
      setError(apiErrorMessage(err, t, 'admin.catalog.promotions.statusError'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('admin.catalog.promotions.title')}
        intro={t('admin.catalog.promotions.intro')}
        actions={
          <button type="button" onClick={openCreate} className="btn btn-primary">
            {t('admin.catalog.promotions.new')}
          </button>
        }
      />
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="promo-search" className="font-label text-sm text-ink">
            {t('admin.catalog.search')}
          </label>
          <input
            id="promo-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('admin.catalog.promotions.searchPlaceholder')}
            className="h-11 rounded-control border border-rule-2 bg-paper px-3 py-2 text-sm"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="promo-status" className="font-label text-sm text-ink">
            {t('admin.catalog.status')}
          </label>
          <select
            id="promo-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as PromoStatus | '')}
            className="h-11 rounded-control border border-rule-2 bg-paper px-3 text-sm"
          >
            <option value="">{t('admin.catalog.all')}</option>
            <option value="ACTIVE">{t(STATUS_KEYS.ACTIVE)}</option>
            <option value="PAUSED">{t(STATUS_KEYS.PAUSED)}</option>
          </select>
        </div>
      </div>

      {notice && (
        <p role="status" className="border-l-4 border-success bg-paper-2 px-4 py-3 text-sm text-ink">
          {notice}
        </p>
      )}
      {error && <FormAlert message={error} />}

      {showForm && (
        <AdminPanel
          title={
            editingId
              ? t('admin.catalog.promotions.editTitle', { code: form.code })
              : t('admin.catalog.promotions.new')
          }
          onCancel={() => {
            setShowForm(false)
            setEditingId(null)
          }}
        >
          <form onSubmit={(e) => void submitForm(e)} className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-label text-ink">{t('admin.catalog.promotions.code')}</span>
              <input
                required
                disabled={Boolean(editingId)}
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-label text-ink">{t('admin.catalog.promotions.name')}</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-label text-ink">{t('admin.catalog.promotions.discountType')}</span>
              <select
                value={form.discountType}
                onChange={(e) =>
                  setForm((f) => ({ ...f, discountType: e.target.value as 'PERCENT' | 'FIXED_AMOUNT' }))
                }
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              >
                <option value="PERCENT">{t('admin.catalog.promotions.percent')}</option>
                <option value="FIXED_AMOUNT">{t('admin.catalog.promotions.fixedAmount')}</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-label text-ink">
                {t(
                  form.discountType === 'PERCENT'
                    ? 'admin.catalog.promotions.discountPercent'
                    : 'admin.catalog.promotions.discountVnd'
                )}
              </span>
              <input
                type="number"
                min={1}
                max={form.discountType === 'PERCENT' ? 100 : undefined}
                required
                value={form.discountValue}
                onChange={(e) => setForm((f) => ({ ...f, discountValue: Number(e.target.value) }))}
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-label text-ink">{t('admin.catalog.promotions.maxDiscount')}</span>
              <input
                type="number"
                min={0}
                value={form.maxDiscountVnd}
                onChange={(e) => setForm((f) => ({ ...f, maxDiscountVnd: Number(e.target.value) }))}
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-label text-ink">{t('admin.catalog.promotions.minOrder')}</span>
              <input
                type="number"
                min={0}
                value={form.minOrderVnd}
                onChange={(e) => setForm((f) => ({ ...f, minOrderVnd: Number(e.target.value) }))}
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-label text-ink">{t('admin.catalog.promotions.totalQuota')}</span>
              <input
                type="number"
                min={1}
                required
                value={form.totalQuota}
                onChange={(e) => setForm((f) => ({ ...f, totalQuota: Number(e.target.value) }))}
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-label text-ink">{t('admin.catalog.promotions.budgetCap')}</span>
              <input
                type="number"
                min={0}
                value={form.budgetVnd}
                onChange={(e) => setForm((f) => ({ ...f, budgetVnd: Number(e.target.value) }))}
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-label text-ink">{t('admin.catalog.promotions.priority')}</span>
              <input
                type="number"
                min={1}
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: Number(e.target.value) }))}
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-label text-ink">{t('admin.catalog.promotions.segmentLabel')}</span>
              <select
                value={form.customerSegment}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    customerSegment: e.target.value as 'ALL' | 'NEW_CUSTOMER' | 'VIP',
                  }))
                }
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              >
                <option value="ALL">{t('admin.catalog.promotions.allCustomers')}</option>
                <option value="NEW_CUSTOMER">{t('admin.catalog.promotions.newCustomers')}</option>
                {form.customerSegment === 'VIP' && (
                  <option value="VIP" disabled>
                    {t('admin.catalog.promotions.vipSegment')}
                  </option>
                )}
              </select>
            </label>
            {form.customerSegment === 'VIP' && (
              <p role="alert" className="text-sm text-error sm:col-span-2">
                {t('admin.catalog.promotions.vipRetired')}
              </p>
            )}
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-label text-ink">{t('admin.catalog.promotions.perCustomer')}</span>
              <input
                type="number"
                min={1}
                value={form.perCustomerLimit}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    perCustomerLimit: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-label text-ink">{t('admin.catalog.promotions.startsAt')}</span>
              <input
                type="datetime-local"
                value={form.startsAt ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-label text-ink">{t('admin.catalog.promotions.endsAt')}</span>
              <input
                type="datetime-local"
                value={form.endsAt ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm sm:col-span-2">
              <span className="font-label text-ink">
                {t('admin.catalog.promotions.categoryIds')}
              </span>
              <input
                value={categoryText}
                onChange={(e) => setCategoryText(e.target.value)}
                placeholder="cat-backpacks, cat-bottles"
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm sm:col-span-2">
              <span className="font-label text-ink">{t('admin.catalog.promotions.skuIds')}</span>
              <input
                value={skuText}
                onChange={(e) => setSkuText(e.target.value)}
                placeholder="SKU-BALO-BLACK-20L, SKU-BOTTLE-BLUE-500ML"
                className="rounded border border-rule-2 bg-paper px-3 py-2"
              />
            </label>
            <div className="flex flex-wrap gap-6 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.autoApply}
                  onChange={(e) => setForm((f) => ({ ...f, autoApply: e.target.checked }))}
                />
                <span>{t('admin.catalog.promotions.autoApplyLabel')}</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.stackable}
                  onChange={(e) => setForm((f) => ({ ...f, stackable: e.target.checked }))}
                />
                <span>{t('admin.catalog.promotions.stackableLabel')}</span>
              </label>
            </div>
            <div className="flex gap-3 sm:col-span-2">
              <button type="submit" disabled={busy || form.customerSegment === 'VIP'} className="btn btn-primary">
                {busy
                  ? t('admin.catalog.saving')
                  : editingId
                    ? t('admin.catalog.promotions.save')
                    : t('admin.catalog.promotions.create')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false)
                  setEditingId(null)
                }}
                className="btn btn-secondary"
              >
                {t('admin.panel.cancel')}
              </button>
            </div>
          </form>
        </AdminPanel>
      )}

      {campaigns.isError ? (
        <FormAlert message={t('admin.catalog.promotions.loadError')} />
      ) : !campaigns.data ? (
        <p role="status" className="text-ink-2">
          {t('admin.catalog.promotions.loading')}
        </p>
      ) : campaigns.data.length === 0 ? (
        <p className="text-ink-2">{t('admin.catalog.promotions.empty')}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                <th className="font-label py-2 pr-4">{t('admin.catalog.promotions.campaign')}</th>
                <th className="font-label py-2 pr-4">{t('admin.catalog.promotions.rule')}</th>
                <th className="font-label py-2 pr-4">{t('admin.catalog.promotions.priorityStack')}</th>
                <th className="font-label py-2 pr-4">{t('admin.catalog.promotions.quota')}</th>
                <th className="font-label py-2 pr-4">{t('admin.catalog.promotions.budget')}</th>
                <th className="font-label py-2 pr-4">{t('admin.catalog.status')}</th>
                <th className="font-label py-2">{t('admin.catalog.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.data.map((c) => (
                <tr key={c.campaignId} className="border-b border-rule align-top">
                  <td className="py-3 pr-4">
                    <p className="font-label text-ink">{c.code}</p>
                    <p className="text-xs text-ink-2">{c.name}</p>
                    {c.autoApply && (
                      <span className="mt-1 block">
                        <StatusBadge>{t('admin.catalog.promotions.autoApply')}</StatusBadge>
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-xs text-ink-2">
                    <p>
                      {c.discountType === 'PERCENT'
                        ? `${c.discountValue}%`
                        : formatVnd(c.discountValue)}
                      {c.maxDiscountVnd > 0
                        ? ` ${t('admin.catalog.promotions.cap', { amount: formatVnd(c.maxDiscountVnd) })}`
                        : ''}
                    </p>
                    <p>
                      {t('admin.catalog.promotions.minOrderValue', {
                        amount: formatVnd(c.minOrderVnd),
                      })}
                    </p>
                    <p>
                      {t('admin.catalog.promotions.segmentValue', {
                        segment: t(SEGMENT_KEYS[c.customerSegment]),
                      })}
                    </p>
                  </td>
                  <td className="py-3 pr-4 text-xs text-ink-2">
                    <p>P{c.priority}</p>
                    <p>
                      {t(
                        c.stackable
                          ? 'admin.catalog.promotions.stackable'
                          : 'admin.catalog.promotions.exclusive'
                      )}
                    </p>
                  </td>
                  <td className="py-3 pr-4 tabular-nums text-xs">
                    {formatCount(c.availableQuota)} / {formatCount(c.reservedQuota)} /{' '}
                    {formatCount(c.consumedQuota)}
                    <span className="block text-muted">
                      {t('admin.catalog.promotions.ofTotal', { total: formatCount(c.totalQuota) })}
                    </span>
                  </td>
                  <td className="py-3 pr-4 tabular-nums text-xs">
                    {c.budgetVnd === 0 ? (
                      t('admin.catalog.promotions.unlimited')
                    ) : (
                      <>
                        {formatVnd(c.budgetConsumedVnd + c.budgetReservedVnd)} /{' '}
                        {formatVnd(c.budgetVnd)}
                      </>
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge tone={c.status === 'ACTIVE' ? 'success' : 'warning'}>
                      {t(STATUS_KEYS[c.status])}
                    </StatusBadge>
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="btn-row"
                      >
                        {t('admin.catalog.edit')}
                      </button>
                      {c.customerSegment === 'VIP' ? (
                        <p className="max-w-[16rem] text-xs text-ink-2">
                          {t('admin.catalog.promotions.vipRetired')}
                        </p>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void toggleStatus(c)}
                          className="btn-row"
                        >
                          {t(
                            c.status === 'ACTIVE'
                              ? 'admin.catalog.promotions.pause'
                              : 'admin.catalog.promotions.resume'
                          )}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import {
  createStocktake,
  listStocktakes,
  STOCKTAKES_KEY,
  submitStocktakeCount,
} from '@/procurement/procurement-api'
import type { Stocktake } from '@/types/procurement'
import { WAREHOUSES } from '@/configs/roles'
import { useI18n, type MessageKey } from '@/i18n'
import { InventoryNav } from './inventory-nav'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'
import { StatusBadge } from './status-badge'
import { ADJUSTMENT_ROLES, holdsAny, WAREHOUSE_OPS_ROLES } from '@/configs/admin-access'
import { STOCK_HANDLING_ROLES } from '@/configs/admin-actions'
import { apiErrorMessage } from '@/services/api/error-message'

interface CountInput {
  skuId: string
  systemOnHand: number
  countedOnHand: number
  unitCostVnd: number
}

const STATUS_KEYS: Record<Stocktake['status'], MessageKey> = {
  IN_PROGRESS: 'admin.stk.status.IN_PROGRESS',
  SUBMITTED: 'admin.stk.status.SUBMITTED',
  COMPLETED: 'admin.stk.status.COMPLETED',
  CANCELLED: 'admin.stk.status.CANCELLED',
}

export function StocktakesAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role={WAREHOUSE_OPS_ROLES} what={t('admin.stk.what')}>
      <StocktakesAdminView />
    </StaffOnly>
  )
}

function StocktakesAdminView() {
  const { data: session } = useSession()
  const roles = session?.user?.roles ?? []
  const canWrite = holdsAny(roles, STOCK_HANDLING_ROLES)
  const canReadAdjustments = holdsAny(roles, ADJUSTMENT_ROLES)
  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const [showStartModal, setShowStartModal] = useState(false)
  const [selectedStocktake, setSelectedStocktake] = useState<Stocktake | null>(null)
  const [warehouseId, setWarehouseId] = useState(WAREHOUSES[0] || 'WH-HCM-01')
  const [startNotes, setStartNotes] = useState('')
  const [formError, setFormError] = useState('')
  const [countInputs, setCountInputs] = useState<CountInput[]>([
    {
      skuId: 'SKU-BACKPACK-BLK',
      systemOnHand: 85,
      countedOnHand: 82,
      unitCostVnd: 150_000,
    },
  ])

  const { data: stocktakes = [], isLoading: loadingStocktakes } = useQuery({
    queryKey: STOCKTAKES_KEY,
    queryFn: () => listStocktakes(),
  })

  const startMutation = useMutation({
    mutationFn: () => createStocktake(warehouseId, startNotes),
    onSuccess: (newStk) => {
      queryClient.invalidateQueries({ queryKey: STOCKTAKES_KEY })
      setShowStartModal(false)
      setSelectedStocktake(newStk)
    },
    onError: (err: unknown) => {
      const msg = apiErrorMessage(err, t, 'admin.stk.startFailed')
      setFormError(msg)
    },
  })

  const countMutation = useMutation({
    mutationFn: ({
      stocktakeId,
      lines,
    }: {
      stocktakeId: string
      lines: Array<{ skuId: string; countedOnHand: number; unitCostVnd?: number }>
    }) => submitStocktakeCount(stocktakeId, lines),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STOCKTAKES_KEY })
      setSelectedStocktake(null)
    },
    onError: (err: unknown) => {
      const msg = apiErrorMessage(err, t, 'admin.stk.submitFailed')
      setFormError(msg)
    },
  })

  const openCountModal = (stk: Stocktake) => {
    setSelectedStocktake(stk)
    setFormError('')
    if (stk.lines && stk.lines.length > 0) {
      setCountInputs(
        stk.lines.map((l) => ({
          skuId: l.skuId,
          systemOnHand: l.systemOnHand,
          countedOnHand: l.countedOnHand,
          unitCostVnd: l.unitCostVnd,
        }))
      )
    }
  }

  const handleAddLine = () => {
    setCountInputs((prev) => [
      ...prev,
      {
        skuId: `SKU-${Date.now().toString().slice(-4)}`,
        systemOnHand: 10,
        countedOnHand: 10,
        unitCostVnd: 100_000,
      },
    ])
  }

  const handleUpdateLine = (index: number, field: keyof CountInput, val: unknown) => {
    setCountInputs((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: val }
      return next
    })
  }

  const handleRemoveLine = (index: number) => {
    setCountInputs((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmitCounts = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    if (!selectedStocktake) return

    countMutation.mutate({
      stocktakeId: selectedStocktake.stocktakeId,
      lines: countInputs.map((l) => ({
        skuId: l.skuId,
        countedOnHand: l.countedOnHand,
        unitCostVnd: l.unitCostVnd,
      })),
    })
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <PageHeader
        title={t('admin.stk.title')}
        intro={t('admin.stk.intro')}
        actions={
          canWrite && <button
            type="button"
            onClick={() => {
              setShowStartModal(true)
              setStartNotes(t('admin.stk.defaultNotes'))
            }}
            className="btn btn-primary"
          >
            {t('admin.stk.start')}
          </button>
        }
      />

      <InventoryNav />

      {/* Policy Callout */}
      <div className="rounded-card border border-rule bg-warning-soft p-4 text-sm text-warning space-y-1">
        <div className="font-semibold">{t('admin.stk.protectionTitle')}</div>
        <div>{t('admin.stk.protection')}</div>
      </div>

      {/* Start Modal */}
      {showStartModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-md rounded-card border border-rule bg-paper p-6 shadow-xl space-y-4 text-sm">
            <h3 className="font-heading text-lg font-bold text-ink">{t('admin.stk.startTitle')}</h3>
            {formError && (
              <div className="rounded-card border border-error bg-error-soft p-3 text-error">
                {formError}
              </div>
            )}
            <div>
              <label className="block font-semibold text-ink mb-1">{t('admin.inv.warehouse')}</label>
              <select
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                className="w-full"
              >
                {WAREHOUSES.map((wh) => (
                  <option key={wh} value={wh}>
                    {wh}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-ink mb-1">{t('admin.stk.sessionNotes')}</label>
              <input
                type="text"
                value={startNotes}
                onChange={(e) => setStartNotes(e.target.value)}
                className="w-full"
                placeholder={t('admin.stk.notesPlaceholder')}
              />
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t border-rule">
              <button
                type="button"
                onClick={() => setShowStartModal(false)}
                className="btn btn-secondary"
              >
                {t('admin.panel.cancel')}
              </button>
              <button
                type="button"
                onClick={() => startMutation.mutate()}
                disabled={startMutation.isPending}
                className="btn btn-primary"
              >
                {startMutation.isPending ? t('admin.stk.starting') : t('admin.stk.startSession')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Count Entry Modal */}
      {selectedStocktake && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-3xl rounded-card border border-rule bg-paper p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <div>
                <h3 className="font-heading text-lg font-bold text-ink">
                  {t('admin.stk.countTitle', { id: selectedStocktake.stocktakeId })}
                </h3>
                <p className="text-sm text-ink-2">
                  {t('admin.stk.countWarehouse', { warehouse: selectedStocktake.warehouseId })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStocktake(null)}
                className="btn-row"
              >
                {t('admin.inv.close')}
              </button>
            </div>

            {formError && (
              <div className="rounded-card border border-error bg-error-soft p-3 text-xs text-error">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitCounts} className="space-y-4 text-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="border-b border-rule bg-paper-2 text-ink font-semibold">
                    <tr>
                      <th className="p-2">{t('admin.inv.sku')}</th>
                      <th className="p-2">{t('admin.stk.systemOnHand')}</th>
                      <th className="p-2">{t('admin.stk.counted')}</th>
                      <th className="p-2">{t('admin.stk.difference')}</th>
                      <th className="p-2">{t('admin.stk.impact')}</th>
                      <th className="p-2 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule">
                    {countInputs.map((line, idx) => {
                      const diff = line.countedOnHand - line.systemOnHand
                      return (
                        <tr key={idx} className={diff < 0 ? 'bg-warning-soft' : diff > 0 ? 'bg-paper-2' : ''}>
                          <td className="p-2">
                            <input
                              type="text"
                              value={line.skuId}
                              onChange={(e) => handleUpdateLine(idx, 'skuId', e.target.value)}
                              className="font-mono w-44"
                              required
                            />
                          </td>
                          <td className="p-2 text-ink-2 font-medium">{line.systemOnHand.toLocaleString(locale)}</td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              value={line.countedOnHand}
                              onChange={(e) =>
                                handleUpdateLine(idx, 'countedOnHand', Number(e.target.value))
                              }
                              className="w-20"
                              required
                            />
                          </td>
                          <td className="p-2 font-semibold">
                            {diff === 0 ? (
                              <span className="text-muted">0</span>
                            ) : diff > 0 ? (
                              <span className="text-ink">{t('admin.stk.surplus', { qty: diff.toLocaleString(locale) })}</span>
                            ) : (
                              <span className="text-error font-bold">
                                {t('admin.stk.shortage', { qty: diff.toLocaleString(locale) })}
                              </span>
                            )}
                          </td>
                          <td className="p-2">
                            {diff < 0 ? (
                              <StatusBadge tone="danger">{t('admin.stk.blocked')}</StatusBadge>
                            ) : diff > 0 ? (
                              <StatusBadge tone="warning">{t('admin.stk.pending')}</StatusBadge>
                            ) : (
                              <span className="text-muted text-xs">{t('admin.stk.match')}</span>
                            )}
                          </td>
                          <td className="p-2 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveLine(idx)}
                              className="btn-row text-error"
                            >
                              {t('admin.stk.remove')}
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div>
                <button
                  type="button"
                  onClick={handleAddLine}
                  className="btn btn-secondary"
                >
                  {t('admin.stk.addLine')}
                </button>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setSelectedStocktake(null)}
                  className="btn btn-secondary"
                >
                  {t('admin.panel.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={countMutation.isPending}
                  className="btn btn-primary"
                >
                  {countMutation.isPending ? t('admin.stk.submitting') : t('admin.stk.submit')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stocktakes List */}
      <div className="rounded-card border border-rule bg-paper p-5 space-y-4">
        <h2 className="font-heading text-lg font-semibold text-ink">{t('admin.stk.sessions')}</h2>
        {loadingStocktakes ? (
          <p className="text-sm text-ink-2">{t('admin.stk.loading')}</p>
        ) : stocktakes.length === 0 ? (
          <p className="text-sm text-ink-2">{t('admin.stk.empty')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-rule bg-paper-2 text-xs font-semibold text-ink-2">
                <tr>
                  <th className="px-3 py-2.5">{t('admin.stk.id')}</th>
                  <th className="px-3 py-2.5">{t('admin.inv.warehouse')}</th>
                  <th className="px-3 py-2.5">{t('admin.inv.status')}</th>
                  <th className="px-3 py-2.5">{t('admin.stk.startedBy')}</th>
                  <th className="px-3 py-2.5">{t('admin.stk.discrepancies')}</th>
                  <th className="px-3 py-2.5 text-right">{t('admin.inv.action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {stocktakes.map((stk) => {
                  const hasDiscrepancy = stk.lines?.some((l) => l.diffQty !== 0)
                  return (
                    <tr key={stk.stocktakeId} className="hover:bg-paper-2">
                      <td className="px-3 py-2.5 font-medium text-ink">{stk.stocktakeId}</td>
                      <td className="px-3 py-2.5 text-ink-2">{stk.warehouseId}</td>
                      <td className="px-3 py-2.5">
                        <StatusBadge
                          tone={stk.status === 'SUBMITTED' || stk.status === 'COMPLETED' ? 'success' : 'warning'}
                        >
                          {t(STATUS_KEYS[stk.status])}
                        </StatusBadge>
                      </td>
                      <td className="px-3 py-2.5 text-ink-2">{stk.startedBy}</td>
                      <td className="px-3 py-2.5 text-xs">
                        {stk.lines && stk.lines.length > 0 ? (
                          hasDiscrepancy ? (
                            <span className="font-semibold text-warning">
                              {t('admin.stk.found')}
                            </span>
                          ) : (
                            <span className="text-success font-medium">{t('admin.stk.fullMatch')}</span>
                          )
                        ) : (
                          <span className="text-ink-2">{t('admin.stk.countsPending')}</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {stk.status === 'IN_PROGRESS' ? (
                          canWrite && (
                            <button
                              type="button"
                              onClick={() => openCountModal(stk)}
                              className="btn-row"
                            >
                              {t('admin.stk.enterCounts')}
                            </button>
                          )
                        ) : canReadAdjustments ? (
                          <Link
                            href="/admin/inventory/adjustments"
                            className="btn-row"
                          >
                            {t('admin.stk.viewAdjustments')}
                          </Link>
                        ) : (
                          <span className="text-muted">{t('admin.stk.viewAdjustments')}</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

'use client'

import { WAREHOUSE_ROLES } from '@/configs/admin-access'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { useState } from 'react'
import {
  createTransfer,
  dispatchTransfer,
  listTransfers,
  receiveTransfer,
  TRANSFERS_KEY,
  type TransferReceiveLine,
  type TransferStatus,
  type WarehouseTransfer,
} from '@/inventory/transfers-api'
import { warehousesInScope } from '@/inventory/scope'
import { WAREHOUSES } from '@/configs/roles'
import { ApiError } from '@/services/api/api-error'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n, type MessageKey } from '@/i18n'
import { Pager } from './pager'
import { StaffOnly } from './staff-only'
import { StatusBadge, type StatusTone } from './status-badge'

const STATUS_KEYS: Record<TransferStatus, MessageKey> = {
  DRAFT: 'admin.trf.status.DRAFT',
  IN_TRANSIT: 'admin.trf.status.IN_TRANSIT',
  RECEIVED: 'admin.trf.status.RECEIVED',
  RECEIVED_WITH_DISCREPANCY: 'admin.trf.status.RECEIVED_WITH_DISCREPANCY',
  CANCELLED: 'admin.trf.status.CANCELLED',
}

const STATUS_TONES: Record<TransferStatus, StatusTone> = {
  DRAFT: 'neutral',
  IN_TRANSIT: 'warning',
  RECEIVED: 'success',
  RECEIVED_WITH_DISCREPANCY: 'danger',
  CANCELLED: 'neutral',
}

export function TransfersAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role={WAREHOUSE_ROLES} what={t('admin.trf.what')}>
      <TransfersPanel />
    </StaffOnly>
  )
}

function TransfersPanel() {
  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const scopedWarehouses = warehousesInScope(session?.user?.warehouseScopes ?? [])
  const hasAll = (session?.user?.warehouseScopes ?? []).includes('ALL')
  const [fromWh, setFromWh] = useState(scopedWarehouses[0] || WAREHOUSES[0])
  const [toWh, setToWh] = useState(
    WAREHOUSES.find((w) => w !== (scopedWarehouses[0] || WAREHOUSES[0])) || WAREHOUSES[1]
  )
  const [skuId, setSkuId] = useState('SKU-BALO-BLACK-20L')
  const [quantity, setQuantity] = useState('4')
  const [editedNotes, setNotes] = useState<string>()
  const notes = editedNotes ?? t('admin.trf.defaultNotes')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [receiving, setReceiving] = useState<WarehouseTransfer | null>(null)
  const [receiveLines, setReceiveLines] = useState<Record<string, TransferReceiveLine>>({})

  const [page, setPage] = useState(1)

  const transfersQuery = useQuery({
    queryKey: [...TRANSFERS_KEY, page],
    queryFn: () => listTransfers(undefined, page),
  })

  const refresh = () => queryClient.invalidateQueries({ queryKey: TRANSFERS_KEY })

  const createMut = useMutation({
    mutationFn: () =>
      createTransfer({
        fromWarehouseId: fromWh,
        toWarehouseId: toWh,
        notes: notes.trim() || undefined,
        items: [{ skuId: skuId.trim(), quantity: Math.max(1, Number(quantity) || 0) }],
      }),
    onSuccess: (created) => {
      setErrorMsg(null)
      setNotice(
        t('admin.trf.created', {
          id: created.transferId,
          from: created.fromWarehouseId,
          to: created.toWarehouseId,
        })
      )
      void refresh()
    },
    onError: (err) => setErrorMsg(err instanceof ApiError ? err.message : t('admin.trf.createFailed')),
  })

  const dispatchMut = useMutation({
    mutationFn: (id: string) => dispatchTransfer(id),
    onSuccess: (trf) => {
      setErrorMsg(null)
      setNotice(t('admin.trf.dispatched', { id: trf.transferId }))
      void refresh()
    },
    onError: (err) => setErrorMsg(err instanceof ApiError ? err.message : t('admin.trf.dispatchFailed')),
  })

  const receiveMut = useMutation({
    mutationFn: ({ id, lines }: { id: string; lines: TransferReceiveLine[] }) =>
      receiveTransfer(id, lines),
    onSuccess: (trf) => {
      setErrorMsg(null)
      setReceiving(null)
      if (trf.status === 'RECEIVED_WITH_DISCREPANCY') {
        const discrepancy = t('admin.trf.discrepancy', { id: trf.transferId })
        setNotice(
          trf.exceptionCaseId
            ? `${discrepancy} ${t('admin.trf.caseOpened', { id: trf.exceptionCaseId })}`
            : discrepancy
        )
      } else {
        setNotice(t('admin.trf.receivedClean', { id: trf.transferId }))
      }
      void refresh()
    },
    onError: (err) => setErrorMsg(err instanceof ApiError ? err.message : t('admin.trf.receiveFailed')),
  })

  const openReceiveModal = (trf: WarehouseTransfer) => {
    const initial: Record<string, TransferReceiveLine> = {}
    for (const it of trf.items) {
      initial[it.skuId] = {
        skuId: it.skuId,
        receivedGoodQty: it.quantity,
        damagedQty: 0,
        missingQty: 0,
      }
    }
    setReceiveLines(initial)
    setReceiving(trf)
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-ink">{t('admin.trf.title')}</h2>
        <p className="mt-1 max-w-[70ch] text-sm text-ink-2">{t('admin.trf.intro')}</p>
      </div>

      {errorMsg && <FormAlert message={errorMsg} />}
      {notice && (
        <div role="status" className="rounded border border-rule bg-paper-2 px-4 py-3 text-sm text-ink">
          {notice}
        </div>
      )}

      {/* Create Transfer Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setErrorMsg(null)
          createMut.mutate()
        }}
        className="rounded-card border border-rule bg-paper p-5 space-y-4"
      >
        <h3 className="font-label text-base font-semibold text-ink">{t('admin.trf.createTitle')}</h3>
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-4">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-label text-ink">{t('admin.trf.from')}</span>
            <select
              value={fromWh}
              onChange={(e) => setFromWh(e.target.value)}
            >
              {(hasAll ? WAREHOUSES : scopedWarehouses).map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-label text-ink">{t('admin.trf.to')}</span>
            <select
              value={toWh}
              onChange={(e) => setToWh(e.target.value)}
            >
              {WAREHOUSES.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-label text-ink">{t('admin.trf.skuId')}</span>
            <input
              type="text"
              value={skuId}
              onChange={(e) => setSkuId(e.target.value)}
              required
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-label text-ink">{t('admin.inv.quantity')}</span>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
          </label>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <label className="flex-1 min-w-[16rem] flex flex-col gap-1 text-sm">
            <span className="font-label text-ink">{t('admin.inv.notes')}</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
          <button
            type="submit"
            disabled={createMut.isPending || fromWh === toWh}
            className="btn btn-primary"
          >
            {createMut.isPending ? t('admin.trf.creating') : t('admin.trf.createDraft')}
          </button>
        </div>
      </form>

      {/* Transfers List */}
      <div className="rounded-card border border-rule bg-paper overflow-x-auto">
        {transfersQuery.isLoading ? (
          <p className="p-6 text-sm text-ink-2">{t('admin.trf.loading')}</p>
        ) : (transfersQuery.data?.items ?? []).length === 0 ? (
          <p className="p-6 text-sm text-ink-2">{t('admin.trf.empty')}</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-rule bg-paper-2 text-xs text-ink-2">
                <th className="px-4 py-3">{t('admin.trf.id')}</th>
                <th className="px-4 py-3">{t('admin.trf.route')}</th>
                <th className="px-4 py-3">{t('admin.trf.items')}</th>
                <th className="px-4 py-3">{t('admin.inv.status')}</th>
                <th className="px-4 py-3">{t('admin.trf.case')}</th>
                <th className="px-4 py-3 text-right">{t('admin.inv.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {(transfersQuery.data?.items ?? []).map((trf) => {
                const canDispatch =
                  trf.status === 'DRAFT' && (hasAll || scopedWarehouses.includes(trf.fromWarehouseId))
                const canReceive =
                  trf.status === 'IN_TRANSIT' && (hasAll || scopedWarehouses.includes(trf.toWarehouseId))
                return (
                  <tr key={trf.transferId}>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-ink">
                      {trf.transferId}
                    </td>
                    <td className="px-4 py-3 text-ink">
                      {trf.fromWarehouseId} &rarr; {trf.toWarehouseId}
                    </td>
                    <td className="px-4 py-3 text-ink-2">
                      {trf.items.map((it) => (
                        <div key={it.skuId}>
                          {it.skuId} &times; {it.quantity.toLocaleString(locale)}
                          {trf.status.startsWith('RECEIVED') && (
                            <span className="ml-2 text-xs text-muted">
                              {t('admin.trf.receivedBreakdown', {
                                good: it.receivedGoodQty.toLocaleString(locale),
                                damaged: it.damagedQty.toLocaleString(locale),
                                missing: it.missingQty.toLocaleString(locale),
                              })}
                            </span>
                          )}
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={STATUS_TONES[trf.status]}>{t(STATUS_KEYS[trf.status])}</StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {trf.exceptionCaseId ? (
                        <Link href="/admin/cases" className="font-mono text-accent underline">
                          {trf.exceptionCaseId}
                        </Link>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {canDispatch && (
                        <button
                          type="button"
                          onClick={() => dispatchMut.mutate(trf.transferId)}
                          disabled={dispatchMut.isPending}
                          className="btn-row"
                        >
                          {t('admin.trf.dispatch')}
                        </button>
                      )}
                      {canReceive && (
                        <button
                          type="button"
                          onClick={() => openReceiveModal(trf)}
                          className="btn-row"
                        >
                          {t('admin.trf.receive')}
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <Pager page={page} pageCount={transfersQuery.data?.pageCount ?? 1} onPageChange={setPage} />

      {/* Receive & QC Modal */}
      {receiving && (
        <div role="dialog" aria-label={t('admin.trf.dialogLabel')} className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-lg rounded-card border border-rule bg-paper p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-ink">
              {t('admin.trf.dialogTitle', {
                id: receiving.transferId,
                from: receiving.fromWarehouseId,
                to: receiving.toWarehouseId,
              })}
            </h3>
            <p className="text-xs text-ink-2">
              {t('admin.trf.dialogHint')}
            </p>
            <div className="space-y-3">
              {receiving.items.map((it) => {
                const line = receiveLines[it.skuId] ?? {
                  skuId: it.skuId,
                  receivedGoodQty: it.quantity,
                  damagedQty: 0,
                  missingQty: 0,
                }
                const updateField = (field: 'receivedGoodQty' | 'damagedQty' | 'missingQty', val: number) => {
                  setReceiveLines((prev) => ({
                    ...prev,
                    [it.skuId]: { ...line, [field]: Math.max(0, val) },
                  }))
                }
                return (
                  <div key={it.skuId} className="rounded border border-rule p-3 space-y-2 text-sm">
                    <div className="font-semibold text-ink">
                      {t('admin.trf.lineTitle', { sku: it.skuId, qty: it.quantity.toLocaleString(locale) })}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <label className="text-xs">
                        {t('admin.trf.good')}
                        <input
                          type="number"
                          min={0}
                          max={it.quantity}
                          value={line.receivedGoodQty}
                          onChange={(e) => updateField('receivedGoodQty', Number(e.target.value))}
                          className="mt-1 w-full"
                        />
                      </label>
                      <label className="text-xs">
                        {t('admin.trf.damaged')}
                        <input
                          type="number"
                          min={0}
                          max={it.quantity}
                          value={line.damagedQty}
                          onChange={(e) => updateField('damagedQty', Number(e.target.value))}
                          className="mt-1 w-full"
                        />
                      </label>
                      <label className="text-xs">
                        {t('admin.trf.missing')}
                        <input
                          type="number"
                          min={0}
                          max={it.quantity}
                          value={line.missingQty}
                          onChange={(e) => updateField('missingQty', Number(e.target.value))}
                          className="mt-1 w-full"
                        />
                      </label>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReceiving(null)}
                className="btn btn-secondary"
              >
                {t('admin.panel.cancel')}
              </button>
              <button
                type="button"
                disabled={receiveMut.isPending}
                onClick={() =>
                  receiveMut.mutate({
                    id: receiving.transferId,
                    lines: Object.values(receiveLines),
                  })
                }
                className="btn btn-primary"
              >
                {receiveMut.isPending ? t('admin.trf.recording') : t('admin.trf.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

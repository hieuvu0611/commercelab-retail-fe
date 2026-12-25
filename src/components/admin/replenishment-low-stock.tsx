'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { holdsAny } from '@/configs/admin-access'
import { REPLENISHMENT_RAISER_ROLES } from '@/configs/admin-actions'
import { useI18n } from '@/i18n'
import {
  listLowStock,
  LOW_STOCK_KEY,
  raiseReplenishment,
  REPLENISHMENTS_KEY,
  setReorderLevel,
} from '@/procurement/procurement-api'
import type { LowStockItem } from '@/types/procurement'
import { ReplenishmentDialog } from './replenishment-dialog'
import { StatusBadge } from './status-badge'

export function LowStockTable({ warehouseId }: { warehouseId: string }) {
  const { t } = useI18n()
  const canRaise = holdsAny(useSession().data?.user?.roles ?? [], REPLENISHMENT_RAISER_ROLES)
  const [raising, setRaising] = useState<LowStockItem | null>(null)
  const query = useQuery({
    queryKey: [...LOW_STOCK_KEY, warehouseId],
    queryFn: () => listLowStock(warehouseId),
  })
  const items = query.data ?? []

  return (
    <section className="rounded-card border border-rule bg-paper">
      <h2 className="font-heading border-b border-rule bg-paper-2 px-4 py-3 text-base font-semibold text-ink">
        {t('admin.repl.lowTitle')}
      </h2>
      {canRaise && <WatchSkuForm warehouseId={warehouseId} />}
      {query.isLoading ? (
        <p className="p-6 text-sm text-muted">{t('admin.repl.loading')}</p>
      ) : query.isError ? (
        <p className="p-6 text-sm text-error">{t('admin.repl.loadFailed')}</p>
      ) : items.length === 0 ? (
        <p className="p-6 text-sm text-muted">{t('admin.repl.lowEmpty')}</p>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-rule text-xs font-semibold text-ink-2">
              <tr>
                <th className="px-4 py-3">{t('admin.inv.sku')}</th>
                <th className="px-4 py-3 text-right">{t('admin.inv.available')}</th>
                <th className="px-4 py-3">{t('admin.repl.level')}</th>
                <th className="px-4 py-3 text-right">{t('admin.inv.action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {items.map((item) => (
                <tr key={item.skuId}>
                  <td className="px-4 py-3 font-medium text-ink">{item.skuId}</td>
                  <td className="px-4 py-3 text-right text-ink">{item.available}</td>
                  <td className="px-4 py-3">
                    {canRaise ? <ReorderLevelForm item={item} /> : item.reorderLevel}
                    {!item.customLevel && <span className="ml-2 text-xs text-muted">{t('admin.repl.defaultLevel')}</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {item.openRequestStatus ? (
                      <StatusBadge tone="warning">{t(`admin.repl.status.${item.openRequestStatus}`)}</StatusBadge>
                    ) : (
                      canRaise && (
                        <button
                          type="button"
                          className="btn-row whitespace-nowrap"
                          aria-label={t('admin.repl.raiseFor', { sku: item.skuId })}
                          onClick={() => setRaising(item)}
                        >
                          {t('admin.repl.raise')}
                        </button>
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {raising && <RaiseDialog item={raising} onClose={() => setRaising(null)} />}
    </section>
  )
}

function WatchSkuForm({ warehouseId }: { warehouseId: string }) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const [skuId, setSkuId] = useState('')
  const [level, setLevel] = useState('')
  const save = useMutation({
    mutationFn: setReorderLevel,
    onSuccess: () => {
      setSkuId('')
      setLevel('')
      return queryClient.invalidateQueries({ queryKey: LOW_STOCK_KEY })
    },
  })

  return (
    <form
      className="flex flex-wrap items-end gap-3 border-b border-rule px-4 py-3"
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate({ warehouseId, skuId: skuId.trim(), reorderLevel: Number(level) })
      }}
    >
      <label className="flex min-w-0 flex-col gap-1 text-xs text-ink-2">
        {t('admin.repl.watchSku')}
        <input required maxLength={64} value={skuId} onChange={(event) => setSkuId(event.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-xs text-ink-2">
        {t('admin.repl.watchLevel')}
        <input
          type="number"
          min={0}
          max={1_000_000}
          required
          value={level}
          onChange={(event) => setLevel(event.target.value)}
          className="w-32"
        />
      </label>
      <button type="submit" className="btn-row" disabled={save.isPending}>
        {t('admin.repl.watchSave')}
      </button>
      {save.isError && (
        <span role="alert" className="text-xs text-error">
          {save.error.message}
        </span>
      )}
    </form>
  )
}

function ReorderLevelForm({ item }: { item: LowStockItem }) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const [level, setLevel] = useState(String(item.reorderLevel))
  const save = useMutation({
    mutationFn: setReorderLevel,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: LOW_STOCK_KEY }),
  })

  return (
    <form
      className="inline-flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate({ warehouseId: item.warehouseId, skuId: item.skuId, reorderLevel: Number(level) })
      }}
    >
      <input
        type="number"
        min={0}
        max={1_000_000}
        required
        aria-label={t('admin.repl.levelFor', { sku: item.skuId })}
        value={level}
        onChange={(event) => setLevel(event.target.value)}
        className="w-24 text-right"
      />
      <button
        type="submit"
        className="btn-row"
        disabled={save.isPending || level === String(item.reorderLevel)}
        aria-label={t('admin.repl.saveLevelFor', { sku: item.skuId })}
      >
        {t('admin.repl.saveLevel')}
      </button>
      {save.isError && (
        <span role="alert" className="text-xs text-error">
          {t('admin.repl.failed')}
        </span>
      )}
    </form>
  )
}

function RaiseDialog({ item, onClose }: { item: LowStockItem; onClose: () => void }) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const [quantity, setQuantity] = useState(String(Math.max(item.reorderLevel * 2 - item.available, 1)))
  const [reason, setReason] = useState('')
  const raise = useMutation({
    mutationFn: raiseReplenishment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LOW_STOCK_KEY })
      queryClient.invalidateQueries({ queryKey: REPLENISHMENTS_KEY })
      onClose()
    },
  })

  return (
    <ReplenishmentDialog
      title={t('admin.repl.raiseTitle', { sku: item.skuId })}
      submitLabel={t('admin.repl.send')}
      isBusy={raise.isPending}
      error={raise.error}
      onClose={onClose}
      onSubmit={() =>
        raise.mutate({
          warehouseId: item.warehouseId,
          skuId: item.skuId,
          quantity: Number(quantity),
          reason: reason.trim(),
        })
      }
    >
      <label className="block text-sm text-ink">
        {t('admin.repl.quantity')}
        <input
          type="number"
          min={1}
          max={1_000_000}
          required
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          className="mt-1 block w-full"
        />
      </label>
      <label className="block text-sm text-ink">
        {t('admin.inv.reason')}
        <textarea
          rows={2}
          maxLength={500}
          required
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className="mt-1 block w-full"
        />
      </label>
    </ReplenishmentDialog>
  )
}

'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useRef, useState, type FormEvent } from 'react'
import { ConfirmDialog } from '@/components/commons/confirm-dialog'
import { FormAlert } from '@/components/auth/form-alert'
import { TextField } from '@/components/forms/text-field'
import {
  SHIPMENTS_KEY,
  deliverShipment,
  failShipmentDelivery,
  getShipment,
  handOverShipment,
  packShipment,
  redeliverShipment,
  returnShipmentToSender,
  scanSku,
  shipmentKey,
  stopBlockedShipment,
} from '@/fulfillment/shipments-api'
import {
  DELIVERY_FOLLOW_UP_ROLES,
  SHIPMENT_ROLES,
  WAREHOUSE_WORK_ROLES,
  isFullyPicked,
  isPickable,
  isStaleVersion,
} from '@/fulfillment/shipment-state'
import { ApiError } from '@/services/api/api-error'
import type { ShipmentDetail } from '@/types/fulfillment'
import { formatVnd } from '@/catalog/money'
import { PageHeader } from './page-header'
import { ParcelReturnPanel } from './parcel-return-panel'
import { SHIPMENT_STATUS_TONES, useDateTime, useShipmentProblem } from './sales-display'
import { ShortagePanel } from './shipment-shortage-panel'
import { StaffOnly } from './staff-only'
import { StatusBadge } from './status-badge'
import { StopAlertBanner } from './stop-alert-banner'
import { useI18n } from '@/i18n'

const PICK_COLUMNS = ['sku', 'ordered', 'picked', 'left'] as const

export function ShipmentAdminDetail({ shipmentId }: { shipmentId: string }) {
  const { t } = useI18n()
  return (
    <StaffOnly role={SHIPMENT_ROLES} what={t('admin.sales.shipments.what')}>
      <StopAlertBanner />
      <ShipmentWorkbench shipmentId={shipmentId} />
    </StaffOnly>
  )
}

function ShipmentWorkbench({ shipmentId }: { shipmentId: string }) {
  const queryClient = useQueryClient()
  const shipment = useQuery({
    queryKey: shipmentKey(shipmentId),
    queryFn: () => getShipment(shipmentId),
    retry: false,
  })
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; message: string }>()
  const [panel, setPanel] = useState<'handover' | 'shortage' | null>(null)
  const { t } = useI18n()
  const dateTime = useDateTime()
  const shipmentProblem = useShipmentProblem()
  const backLink = (
    <Link href="/admin/shipments" className="btn-row">
      {t('admin.sales.shipment.back')}
    </Link>
  )
  const [skuCode, setSkuCode] = useState('')
  const [quantity, setQuantity] = useState('1')
  const skuRef = useRef<HTMLInputElement>(null)
  const [returnReason, setReturnReason] = useState('')
  const { data: session } = useSession()
  const roles: readonly string[] = session?.user?.roles ?? []
  const worksWarehouse = WAREHOUSE_WORK_ROLES.some((role) => roles.includes(role))
  const followsDelivery = DELIVERY_FOLLOW_UP_ROLES.some((role) => roles.includes(role))

  /** Every action answers with the shipment as it is now; a stale version reloads it. */
  const settle = {
    onSuccess: (updated: ShipmentDetail, message?: string) => {
      queryClient.setQueryData(shipmentKey(shipmentId), updated)
      void queryClient.invalidateQueries({ queryKey: SHIPMENTS_KEY })
      setFeedback(message ? { kind: 'ok', message } : undefined)
    },
    onError: (error: unknown) => {
      if (isStaleVersion(error))
        void queryClient.invalidateQueries({ queryKey: shipmentKey(shipmentId) })
      setFeedback({ kind: 'error', message: shipmentProblem(error) })
    },
  }
  const version = shipment.data?.version ?? 0
  const scan = useMutation({
    mutationFn: (input: { skuId: string; quantity: number }) =>
      scanSku(shipmentId, { ...input, version }),
    onSuccess: (updated, input) => {
      settle.onSuccess(updated, t('admin.sales.shipment.msg.picked', { quantity: input.quantity, sku: input.skuId }))
      setSkuCode('')
      setQuantity('1')
    },
    onError: settle.onError,
    onSettled: () => skuRef.current?.focus(),
  })
  const pack = useMutation({
    mutationFn: () => packShipment(shipmentId, version),
    onSuccess: (updated) => settle.onSuccess(updated, t('admin.sales.shipment.msg.packed')),
    onError: settle.onError,
  })
  const handOver = useMutation({
    mutationFn: () => handOverShipment(shipmentId, version),
    onSuccess: (updated) => settle.onSuccess(updated, t('admin.sales.shipment.msg.handedOver')),
    onError: settle.onError,
    onSettled: () => setPanel(null),
  })
  const collectCod = useMutation({
    mutationFn: () => deliverShipment(shipmentId, version),
    onSuccess: (updated) =>
      settle.onSuccess(updated, t('admin.sales.shipment.msg.cod')),
    onError: settle.onError,
  })
  const confirmDelivery = useMutation({
    mutationFn: () => deliverShipment(shipmentId, version),
    onSuccess: (updated) => settle.onSuccess(updated, t('admin.sales.shipment.msg.delivered')),
    onError: settle.onError,
  })
  const cancelCod = useMutation({
    mutationFn: () =>
      failShipmentDelivery(
        shipmentId,
        version,
        'Carrier delivery failed or customer rejected parcel'
      ),
    onSuccess: (updated) => settle.onSuccess(updated, t('admin.sales.shipment.msg.failed')),
    onError: settle.onError,
  })
  const redeliver = useMutation({
    mutationFn: () => redeliverShipment(shipmentId, version),
    onSuccess: (updated) => settle.onSuccess(updated, t('admin.sales.shipment.msg.redeliver')),
    onError: settle.onError,
  })
  const sendBack = useMutation({
    mutationFn: () => returnShipmentToSender(shipmentId, version, returnReason.trim()),
    onSuccess: (updated) => settle.onSuccess(updated, t('admin.sales.shipment.msg.returning')),
    onError: settle.onError,
  })
  const stopBlocked = useMutation({
    mutationFn: () => stopBlockedShipment(shipmentId, version),
    onSuccess: (updated) => settle.onSuccess(updated, t('admin.sales.shipment.msg.stopped')),
    onError: settle.onError,
  })

  if (shipment.isError) {
    const isScope = shipment.error instanceof ApiError && shipment.error.status === 403
    return (
      <div className="flex flex-col gap-3">
        <PageHeader title={t('admin.sales.shipment.genericTitle')} actions={backLink} />
        <FormAlert
          message={isScope ? shipmentProblem(shipment.error) : t('admin.sales.shipment.loadError')}
        />
      </div>
    )
  }
  if (!shipment.data)
    return (
      <p role="status" className="mt-6 text-ink-2">
        {t('admin.sales.shipment.loading')}
      </p>
    )

  const data = shipment.data
  const canPick = worksWarehouse && isPickable(data) && !data.stopConfirmedAt
  const canHandover = worksWarehouse && data.status === 'PACKED' && !data.stopConfirmedAt
  const isBusy =
    scan.isPending ||
    pack.isPending ||
    handOver.isPending ||
    collectCod.isPending ||
    confirmDelivery.isPending ||
    cancelCod.isPending ||
    redeliver.isPending ||
    sendBack.isPending ||
    stopBlocked.isPending

  const submitScan = (event: FormEvent) => {
    event.preventDefault()
    const skuId = skuCode.trim()
    const count = Number(quantity)
    if (!skuId) return setFeedback({ kind: 'error', message: t('admin.sales.shipment.needSku') })
    if (!Number.isInteger(count) || count < 1)
      return setFeedback({
        kind: 'error',
        message: t('admin.sales.shipment.badQuantity'),
      })
    scan.mutate({ skuId, quantity: count })
  }

  return (
    <div>
      <PageHeader title={t('admin.sales.shipment.title', { id: data.shipmentId })} actions={backLink} />
      <dl className="mt-4 grid max-w-[34rem] grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
        <dt className="text-ink-2">{t('admin.sales.shipment.order')}</dt>
        <dd>{data.orderId}</dd>
        <dt className="text-ink-2">{t('admin.sales.shipment.warehouse')}</dt>
        <dd>{data.warehouseId}</dd>
        <dt className="text-ink-2">{t('admin.sales.shipment.status')}</dt>
        <dd>
          <StatusBadge tone={SHIPMENT_STATUS_TONES[data.status]}>
            {t(`admin.sales.shipmentStatus.${data.status}`)}
          </StatusBadge>
        </dd>
        <dt className="text-ink-2">{t('admin.sales.shipment.payment')}</dt>
        <dd>
          {data.paymentMethod === 'COD' ? (
            <span className="font-semibold text-warning">
              {t('admin.sales.shipment.codCollect', { amount: formatVnd(data.codAmountToCollect ?? 0) })}
            </span>
          ) : data.paymentMethod === 'EXCHANGE' ? (
            t('order.exchange.method')
          ) : (
            t('admin.sales.shipment.prepaidOnline')
          )}
        </dd>
        {data.dueAt && (
          <>
            <dt className="text-ink-2">{t('admin.sales.shipment.due')}</dt>
            <dd>{dateTime(data.dueAt)}</dd>
          </>
        )}
        {data.handedOverAt && (
          <>
            <dt className="text-ink-2">{t('admin.sales.shipment.handedOver')}</dt>
            <dd>{dateTime(data.handedOverAt)}</dd>
          </>
        )}
      </dl>

      {data.status === 'PICK_BLOCKED' && (
        <p className="mt-4 max-w-[40rem] border-l-4 border-error bg-paper-2 px-4 py-3 text-sm text-ink">
          {t('admin.sales.shipment.shortageReported', { reason: data.failureReason ?? '' })}
        </p>
      )}

      <div aria-live="polite" className="mt-4 max-w-[40rem]">
        {feedback?.kind === 'ok' && (
          <p
            role="status"
            className="border-l-4 border-success bg-paper-2 px-4 py-3 text-sm text-ink"
          >
            {feedback.message}
          </p>
        )}
        {feedback?.kind === 'error' && <FormAlert message={feedback.message} />}
      </div>

      {canPick && (
        <form onSubmit={submitScan} className="mt-4 flex flex-wrap items-end gap-3" noValidate>
          <div className="w-64">
            <TextField
              ref={skuRef}
              label={t('admin.sales.shipment.sku')}
              value={skuCode}
              onChange={(event) => setSkuCode(event.target.value)}
              autoComplete="off"
              autoFocus
              hint={t('admin.sales.shipment.skuHint')}
            />
          </div>
          <div className="w-24">
            <TextField
              label={t('admin.sales.shipment.quantity')}
              type="number"
              inputMode="numeric"
              min={1}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={isBusy}>
            {t('admin.sales.shipment.pick')}
          </button>
        </form>
      )}

      <div className="relative mt-8 overflow-x-auto">
        <table className="w-full min-w-[30rem] max-w-[44rem] border-collapse text-left text-sm">
          <caption className="sr-only">{t('admin.sales.shipment.pickList')}</caption>
          <thead>
            <tr className="border-b border-rule-2 text-ink">
              {PICK_COLUMNS.map((column) => (
                <th key={column} scope="col" className="font-label py-3 pr-4">
                  {t(`admin.sales.shipment.col.${column}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.lines.map((line) => (
              <tr key={line.skuId} className="border-b border-rule align-top">
                <th scope="row" className="py-3 pr-4 font-normal text-ink">
                  {line.skuId}
                </th>
                <td className="py-3 pr-4 tabular-nums">{line.orderedQuantity}</td>
                <td className="py-3 pr-4 tabular-nums">{line.pickedQuantity}</td>
                <td className="py-3 tabular-nums">
                  {Math.max(line.orderedQuantity - line.pickedQuantity, 0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        {canPick && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={isBusy || !isFullyPicked(data)}
            onClick={() => pack.mutate()}
          >
            {t('admin.sales.shipment.pack')}
          </button>
        )}
        {canHandover && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={isBusy}
            onClick={() => setPanel('handover')}
          >
            {t('admin.sales.shipment.handover')}
          </button>
        )}
        {canPick && (
          <button type="button" className="btn btn-secondary" onClick={() => setPanel('shortage')}>
            {t('admin.sales.shipment.shortage')}
          </button>
        )}
        {(data.status === 'HANDED_OVER' || data.status === 'IN_TRANSIT') && (
          <>
            {data.paymentMethod === 'COD' ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={isBusy}
                onClick={() => collectCod.mutate()}
              >
                {t('admin.sales.shipment.confirmCod')}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                disabled={isBusy}
                onClick={() => confirmDelivery.mutate()}
              >
                {t('admin.sales.shipment.confirmDelivered')}
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary text-error"
              disabled={isBusy}
              onClick={() => cancelCod.mutate()}
            >
              {t('admin.sales.shipment.deliveryFailed')}
            </button>
          </>
        )}
        {data.status === 'PICK_BLOCKED' && worksWarehouse && data.stopAllowed && (
          <button type="button" className="btn btn-secondary" disabled={isBusy} onClick={() => stopBlocked.mutate()}>
            {t('admin.sales.shipment.stopBlocked')}
          </button>
        )}
      </div>

      {data.status === 'DELIVERY_FAILED' && followsDelivery && (
        <div className="mt-4 flex max-w-[34rem] flex-col gap-3">
          <button
            type="button"
            className="btn btn-primary self-start"
            disabled={isBusy}
            onClick={() => redeliver.mutate()}
          >
            {t('admin.sales.shipment.redeliver')}
          </button>
          <TextField
            label={t('admin.sales.shipment.returnReason')}
            value={returnReason}
            maxLength={500}
            onChange={(event) => setReturnReason(event.target.value)}
          />
          <button
            type="button"
            className="btn btn-secondary self-start"
            disabled={isBusy || !returnReason.trim()}
            onClick={() => sendBack.mutate()}
          >
            {t('admin.sales.shipment.returnToWarehouse')}
          </button>
        </div>
      )}

      {data.status === 'RETURN_TO_SENDER' && worksWarehouse && (
        <ParcelReturnPanel
          shipment={data}
          onReceived={(updated) => settle.onSuccess(updated, t('admin.sales.shipment.msg.returned'))}
          onFailed={settle.onError}
        />
      )}
      {canPick && !isFullyPicked(data) && (
        <p className="mt-2 text-sm text-muted">{t('admin.sales.shipment.pickAll')}</p>
      )}

      {canHandover && panel === 'handover' && (
        <ConfirmDialog
          title={t('admin.sales.shipment.dialogTitle')}
          confirmLabel={t('admin.sales.shipment.dialogConfirm')}
          cancelLabel={t('admin.sales.shipment.dialogCancel')}
          isBusy={handOver.isPending}
          onConfirm={() => handOver.mutate()}
          onCancel={() => setPanel(null)}
        >
          {t('admin.sales.shipment.dialogBody', { id: data.orderId })}
        </ConfirmDialog>
      )}
      {panel === 'shortage' && (
        <ShortagePanel
          shipmentId={shipmentId}
          lines={data.lines}
          version={data.version}
          onCancel={() => setPanel(null)}
          onDone={(updated) => {
            settle.onSuccess(updated, t('admin.sales.shipment.msg.shortage'))
            if ((updated.totalParcels ?? 1) > 1)
              void queryClient.invalidateQueries({ queryKey: shipmentKey(shipmentId) })
            setPanel(null)
          }}
          onFailed={settle.onError}
        />
      )}
    </div>
  )
}

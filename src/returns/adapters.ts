import {
  RETURN_REASONS,
  RETURN_STATUSES,
  type ApprovalRecord,
  type ExceptionalRefund,
  type BackofficeReturnDetail,
  type ReturnCase,
  type ReturnLine,
  type ReturnRefund,
  type ReturnCaseReason,
  UNDELIVERED_REASON,
  type ReturnStatus,
} from '@/types/returns'

type Raw = Record<string, unknown>

const asRaw = (value: unknown): Raw =>
  value !== null && typeof value === 'object' ? (value as Raw) : {}

const text = (value: unknown): string => (typeof value === 'string' ? value : '')

const whole = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : 0

/** An unrecognised status is read as REQUESTED: the earliest state, so no action is offered that the case may not allow. */
const returnStatus = (value: unknown): ReturnStatus =>
  RETURN_STATUSES.find((status) => status === value) ?? 'REQUESTED'

/** An unrecognised reason is read as a change of mind: the reading that never promises a shipping refund. */
const returnReason = (value: unknown): ReturnCaseReason =>
  value === UNDELIVERED_REASON
    ? UNDELIVERED_REASON
    : (RETURN_REASONS.find((reason) => reason.code === value)?.code ?? 'CHANGED_MIND')

export function toReturnLine(raw: unknown): ReturnLine {
  const line = asRaw(raw)
  return {
    skuId: text(line.skuId),
    skuName: text(line.skuName) || text(line.skuId),
    quantity: whole(line.quantity),
    receivedQuantity: whole(line.receivedQuantity),
    passedQuantity: whole(line.qcPassedQuantity ?? line.qcPassed),
    failedQuantity: whole(line.qcFailedQuantity ?? line.qcFailed),
    ...(line.acceptedQuantity !== undefined ? { acceptedQuantity: whole(line.acceptedQuantity) } : {}),
    allocatedUnitPaidVnd: whole(line.allocatedUnitPaidVnd),
  }
}

/** A refund is only present once one was proposed; anything but a completed status is read as still pending. */
export function toReturnRefund(raw: unknown): ReturnRefund | null {
  if (raw === null || typeof raw !== 'object') return null
  const refund = asRaw(raw)
  const amountVnd = whole(refund.amountVnd)
  if (amountVnd <= 0) return null
  const done = refund.status === 'COMPLETED' || refund.status === 'REFUNDED'
  return {
    amountVnd,
    goodsVnd: whole(refund.goodsVnd),
    shippingVnd: whole(refund.shippingVnd),
    status: done ? 'COMPLETED' : 'PENDING',
  }
}

export function toReturnCase(raw: unknown): ReturnCase {
  const item = asRaw(raw)
  const rawLines = Array.isArray(item.items)
    ? item.items
    : Array.isArray(item.lines)
      ? item.lines
      : []
  return {
    returnId: text(item.returnId),
    orderId: text(item.orderId),
    status: returnStatus(item.status),
    reason: returnReason(item.reason),
    lines: rawLines.map(toReturnLine),
    createdAt: text(item.createdAt),
    updatedAt: text(item.updatedAt) || text(item.createdAt),
    refund: toReturnRefund(item.refund),
    rejectionNote: text(item.rejectionNote),
  }
}

export function toBackofficeReturnDetail(raw: unknown): BackofficeReturnDetail {
  const item = asRaw(raw)
  const base = toReturnCase(raw)
  const timeline = Array.isArray(item.timeline) ? item.timeline : item.history
  return {
    ...base,
    userId: text(item.customerId) || text(item.userId),
    warehouseId: text(item.warehouseId),
    history: Array.isArray(timeline)
      ? timeline.map((h: unknown) => {
          const entry = asRaw(h)
          return {
            at: text(entry.at),
            type: text(entry.type) || text(entry.note),
            actor: text(entry.actor),
          }
        })
      : [],
    ...(item.linkedOrderId ? { linkedOrderId: text(item.linkedOrderId) } : {}),
    ...(item.decidedAt ? { decidedAt: text(item.decidedAt), sellerFault: item.sellerFault === true } : {}),
  }
}

const APPROVAL_STATUSES: readonly ApprovalRecord['status'][] = ['PENDING', 'APPROVED', 'REJECTED', 'EXECUTED']

function toApprovalStatus(raw: unknown): ApprovalRecord['status'] {
  return APPROVAL_STATUSES.find((status) => status === raw) ?? 'PENDING'
}

export function toExceptionalRefund(raw: unknown): ExceptionalRefund {
  const item = asRaw(raw)
  return {
    refundId: text(item.refundId),
    orderId: text(item.orderId),
    amountVnd: whole(item.amountVnd),
    reason: text(item.reason),
    status: item.status === 'PAID' ? 'PAID' : item.status === 'PAYING' ? 'PAYING' : 'REQUESTED',
    approvalStatus: toApprovalStatus(item.approvalStatus),
    createdAt: text(item.createdAt),
  }
}

export function toApprovalRecord(raw: unknown): ApprovalRecord {
  const item = asRaw(raw)
  return {
    id: text(item.id || item.approvalId),
    rmaId: text(item.rmaId || item.referenceId),
    referenceId: text(item.referenceId || item.rmaId),
    quantityDiff: item.quantityDiff !== undefined ? whole(item.quantityDiff) : 0,
    makerUserId: text(item.makerUserId),
    requestType: text(item.requestType),
    amountVnd: whole(item.amountVnd),
    status: toApprovalStatus(item.status),
    ...(item.orderId ? { orderId: text(item.orderId) } : {}),
    reason: text(item.reason),
    checkerUserId: item.checkerUserId ? text(item.checkerUserId) : undefined,
    checkerRole: item.checkerRole ? text(item.checkerRole) : undefined,
    decisionNote: item.decisionNote ? text(item.decisionNote) : undefined,
    createdAt: text(item.createdAt),
    updatedAt: text(item.updatedAt) || text(item.createdAt),
  }
}

import type { MockRequest, MockResponse } from '@/auth/mock-api'
import {
  getMockFulfillmentState,
  isoTime,
  type MockFulfillmentState,
} from '@/fulfillment/mock-fulfillment'
import { getMockOrderState, type MockOrderState } from '@/orders/mock-orders'
import {
  getMockReturnsState,
  type MockApprovalRecord,
  type MockExceptionalRefund,
  type MockReturn,
  type MockReturnsState,
} from './mock-returns-state'

export interface BackofficeReturnsCaller {
  name: string
  roles: string[]
  warehouseScopes: string[]
}

export interface BackofficeReturnsMockDeps {
  orders: MockOrderState
  fulfillment: MockFulfillmentState
  returns: MockReturnsState
  now: () => number
}

const defaultDeps = (): BackofficeReturnsMockDeps => ({
  orders: getMockOrderState(),
  fulfillment: getMockFulfillmentState(),
  returns: getMockReturnsState(),
  now: Date.now,
})

const failure = (
  status: number,
  code: string,
  message: string,
  errors?: Record<string, string[]>
): MockResponse => ({
  status,
  body: { message, code, status, ...(errors && { errors }) },
})

const ok = (data: unknown, message = 'OK', status = 200, metadata?: Record<string, unknown>): MockResponse => ({
  status,
  body: {
    message,
    data,
    ...(metadata && { metadata }),
  },
})

const STAFF_ROLES = [
  'SUPPORT_AGENT',
  'SUPPORT_LEAD',
  'SUPPORT_STAFF',
  'WAREHOUSE_STAFF',
  'WAREHOUSE_MGR',
  'FINANCE',
  'FINANCE_STAFF',
  'FINANCE_MGR',
  'OPS_MGR',
  'ACCESS_ADMIN',
  'ADMIN',
]

const inScope = (caller: BackofficeReturnsCaller, warehouseId: string) =>
  caller.roles.includes('ADMIN') ||
  caller.roles.includes('ACCESS_ADMIN') ||
  caller.warehouseScopes.includes('ALL') ||
  caller.warehouseScopes.includes(warehouseId)

const backofficeView = (item: MockReturn) => ({
  returnId: item.returnId,
  orderId: item.orderId,
  userId: item.userId,
  warehouseId: item.warehouseId,
  status: item.status,
  reason: item.reason,
  items: item.lines.map((l) => ({
    skuId: l.skuId,
    skuName: l.skuName,
    quantity: l.quantity,
    receivedQuantity: l.receivedQuantity,
    qcPassedQuantity: l.qcPassed,
    qcFailedQuantity: l.qcFailed,
    acceptedQuantity: l.acceptedQuantity ?? 0,
    allocatedUnitPaidVnd: l.allocatedUnitPaidVnd,
  })),
  lines: item.lines.map((l) => ({
    skuId: l.skuId,
    skuName: l.skuName,
    quantity: l.quantity,
    receivedQuantity: l.receivedQuantity,
    qcPassedQuantity: l.qcPassed,
    qcFailedQuantity: l.qcFailed,
    acceptedQuantity: l.acceptedQuantity ?? 0,
    allocatedUnitPaidVnd: l.allocatedUnitPaidVnd,
  })),
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
  rejectionNote: item.rejectionNote,
  refund: item.refund,
  history: item.history,
  ...(item.linkedOrderId ? { linkedOrderId: item.linkedOrderId } : {}),
  ...(item.decidedAt ? { decidedAt: item.decidedAt, sellerFault: item.sellerFault } : {}),
})

function seedReturnsIfEmpty(deps: BackofficeReturnsMockDeps) {
  if (deps.returns.returns.size > 0) return

  const at = isoTime(deps.now() - 3600 * 1000)
  const item: MockReturn = {
    returnId: 'RMA-001',
    orderId: 'O-001',
    userId: 'user-001',
    warehouseId: 'WH-HCM-01',
    reason: 'CHANGED_MIND',
    status: 'REQUESTED',
    lines: [
      {
        skuId: 'BP-1',
        skuName: 'Backpack Explorer',
        quantity: 1,
        receivedQuantity: 0,
        qcPassed: 0,
        qcFailed: 0,
        allocatedUnitPaidVnd: 270000,
      },
    ],
    createdAt: at,
    updatedAt: at,
    rejectionNote: '',
    refund: null,
    history: [{ at, type: 'REQUESTED', actor: 'customer' }],
  }
  deps.returns.returns.set('RMA-001', item)
}

const refundView = (refund: MockExceptionalRefund, deps: BackofficeReturnsMockDeps) => ({
  ...refund,
  approvalStatus: deps.returns.approvals.get(refund.approvalId)?.status ?? 'PENDING',
})

const listRefunds = (orderId: string, deps: BackofficeReturnsMockDeps) =>
  ok(
    [...deps.returns.exceptionalRefunds.values()]
      .filter((refund) => refund.orderId === orderId)
      .reverse()
      .map((refund) => refundView(refund, deps))
  )

function requestRefund(
  orderId: string,
  body: unknown,
  caller: BackofficeReturnsCaller,
  deps: BackofficeReturnsMockDeps
): MockResponse {
  const order = deps.orders.orders.get(orderId)
  if (!order) return failure(404, 'ORDER_NOT_FOUND', `Order ${orderId} not found`)
  const { amountVnd, reason } = (body ?? {}) as { amountVnd?: number; reason?: string }
  if (!amountVnd || !Number.isSafeInteger(amountVnd) || amountVnd < 0 || !reason?.trim()) {
    return failure(400, 'VALIDATION_FAILED', 'A whole positive amount and a reason are required')
  }
  const captured = ['CAPTURED', 'COLLECTED'].includes(order.paymentStatus) ? order.totalPayableVnd : 0
  const paid = [...deps.returns.exceptionalRefunds.values()]
    .filter((refund) => refund.orderId === orderId && refund.status === 'PAID')
    .reduce((total, refund) => total + refund.amountVnd, 0)
  if (amountVnd > captured - paid) {
    return failure(409, 'CONFLICT', 'The amount is above what can still be refunded')
  }

  deps.returns.counter += 1
  const at = isoTime(deps.now())
  const refundId = `EXR-${deps.returns.counter}`
  const approvalId = `APP-EXR-${deps.returns.counter}`
  deps.returns.approvals.set(approvalId, {
    id: approvalId,
    rmaId: refundId,
    referenceId: refundId,
    orderId,
    makerUserId: caller.name,
    requestType: 'EXCEPTION_REFUND',
    amountVnd,
    status: 'PENDING',
    reason,
    createdAt: at,
    updatedAt: at,
  })
  const refund: MockExceptionalRefund = {
    refundId,
    orderId,
    amountVnd,
    reason,
    status: 'REQUESTED',
    approvalId,
    createdAt: at,
  }
  deps.returns.exceptionalRefunds.set(refundId, refund)
  return ok(refundView(refund, deps), 'Exceptional refund sent for approval', 201)
}

function payRefundOnce(refundId: string, deps: BackofficeReturnsMockDeps): MockResponse {
  const refund = deps.returns.exceptionalRefunds.get(refundId)
  if (!refund) return failure(404, 'REFUND_NOT_FOUND', `Refund ${refundId} not found`)
  if (refund.status === 'PAID') return failure(409, 'CONFLICT', 'This refund has already been paid')
  const approval = deps.returns.approvals.get(refund.approvalId)
  if (approval?.status !== 'APPROVED') return failure(403, 'FORBIDDEN', 'This refund has not been approved')
  approval.status = 'EXECUTED'
  refund.status = 'PAID'
  return ok(refundView(refund, deps), 'Exceptional refund paid', 201)
}

export function handleBackofficeReturnsMock(
  request: MockRequest,
  caller: BackofficeReturnsCaller | null,
  deps: BackofficeReturnsMockDeps = defaultDeps()
): MockResponse | null {
  const { method } = request
  const path = request.path.replace(/^\/backoffice\//, '/admin/')

  // Match /admin/returns, /backoffice/returns, /admin/approvals, and /backoffice/approvals
  const orderRefunds = path.match(/^\/admin\/orders\/([^/]+)\/exceptional-refunds$/)
  const payRefund = method === 'POST' && path.match(/^\/admin\/exceptional-refunds\/([^/]+)\/pay$/)
  const isListReturns = method === 'GET' && path === '/admin/returns'
  const isReturnDetail = method === 'GET' && path.match(/^\/admin\/returns\/([^/]+)$/)
  const isReturnAction = method === 'POST' && path.match(/^\/admin\/returns\/([^/]+)\/(approve|receive|qc|decision|refund|request-approval|reject|exchange)$/)
  const isListApprovals = method === 'GET' && path === '/admin/approvals'
  const isDecideApproval = method === 'POST' && path.match(/^\/admin\/approvals\/([^/]+)\/decide$/)

  if (!isListReturns && !isReturnDetail && !isReturnAction && !isListApprovals && !isDecideApproval && !orderRefunds && !payRefund) {
    return null
  }

  if (!caller) {
    return failure(401, 'UNAUTHORIZED', 'A valid staff access token is required')
  }

  const hasStaffRole = caller.roles.some((r) => STAFF_ROLES.includes(r))
  if (!hasStaffRole) {
    return failure(403, 'FORBIDDEN', 'Staff permission required for returns administration')
  }

  seedReturnsIfEmpty(deps)

  if (orderRefunds) {
    const orderId = decodeURIComponent(orderRefunds[1])
    return method === 'POST' ? requestRefund(orderId, request.body, caller, deps) : listRefunds(orderId, deps)
  }
  if (payRefund) {
    return payRefundOnce(decodeURIComponent(payRefund[1]), deps)
  }

  // 1. List Returns
  if (isListReturns) {
    const status = request.query?.status
    const warehouseId = request.query?.warehouseId
    const orderId = request.query?.orderId

    const all = [...deps.returns.returns.values()]
      .filter((r) => inScope(caller, r.warehouseId))
      .filter((r) => (!status || r.status === status))
      .filter((r) => (!warehouseId || r.warehouseId === warehouseId))
      .filter((r) => (!orderId || r.orderId === orderId))
      .reverse()

    return ok(all.map(backofficeView), 'Returns retrieved successfully', 200, {
      total: all.length,
      page: 1,
      pageCount: 1,
      limit: 20,
    })
  }

  // 2. Return Detail
  if (isReturnDetail) {
    const rmaId = decodeURIComponent(isReturnDetail[1])
    const item = deps.returns.returns.get(rmaId)
    if (!item) {
      return failure(404, 'RETURN_NOT_FOUND', `Return ${rmaId} not found`)
    }
    if (!inScope(caller, item.warehouseId)) {
      return failure(403, 'FORBIDDEN_WAREHOUSE_SCOPE', 'Return belongs to a warehouse outside your scope')
    }
    return ok(backofficeView(item), 'Return detail retrieved')
  }

  // 3. Return Actions
  if (isReturnAction) {
    const rmaId = decodeURIComponent(isReturnAction[1])
    const action = isReturnAction[2]
    const item = deps.returns.returns.get(rmaId)
    if (!item) {
      return failure(404, 'RETURN_NOT_FOUND', `Return ${rmaId} not found`)
    }
    if (!inScope(caller, item.warehouseId)) {
      return failure(403, 'FORBIDDEN_WAREHOUSE_SCOPE', 'Return belongs to a warehouse outside your scope')
    }

    const at = isoTime(deps.now())
    const body =
      request.body !== null && typeof request.body === 'object'
        ? (request.body as Record<string, unknown>)
        : {}

    if (action === 'approve') {
      if (item.status !== 'REQUESTED') {
        return failure(409, 'CONFLICT', 'Only a requested return can be approved')
      }
      item.status = 'APPROVED'
      item.updatedAt = at
      item.history.push({ at, type: 'APPROVED', actor: caller.name })
      return ok(backofficeView(item), 'Return request approved')
    }

    // 3a. Receive
    if (action === 'receive') {
      item.status = 'RECEIVED'
      item.updatedAt = at
      for (const line of item.lines) {
        line.receivedQuantity = line.quantity
      }
      item.history.push({ at, type: 'RECEIVED', actor: caller.name })
      return ok(backofficeView(item), 'Return parcel received by warehouse')
    }

    // 3b. QC
    if (action === 'qc') {
      const results = (Array.isArray(body.results) ? body.results : []) as Array<{
        skuId: string
        passedQuantity: number
        failedQuantity: number
      }>

      let totalPassed = 0
      for (const res of results) {
        const line = item.lines.find((l) => l.skuId === res.skuId)
        if (line) {
          line.qcPassed = res.passedQuantity
          line.qcFailed = res.failedQuantity
          totalPassed += res.passedQuantity
        }
      }

      item.status = totalPassed > 0 ? 'QC_PASSED' : 'QC_FAILED'
      item.updatedAt = at
      item.history.push({ at, type: 'QC_INSPECTED', actor: caller.name })

      return ok(backofficeView(item), 'QC inspection recorded successfully')
    }

    if (action === 'decision') {
      if (item.decidedAt || item.linkedOrderId || (item.status !== 'QC_PASSED' && item.status !== 'QC_FAILED')) {
        return failure(409, 'CONFLICT', 'This return is not waiting for a refund decision')
      }
      const sellerFault = body.sellerFault === true
      const wanted = (Array.isArray(body.lines) ? body.lines : []) as Array<{
        skuId: string
        acceptedQuantity: number
      }>
      const accepted = item.lines.map((line) => ({
        line,
        units: wanted.find((w) => w.skuId === line.skuId)?.acceptedQuantity,
      }))
      if (accepted.some(({ units }) => units === undefined)) {
        return failure(400, 'VALIDATION_FAILED', 'List every returned SKU exactly once')
      }
      if (
        accepted.some(({ line, units = 0 }) => units > (sellerFault ? line.receivedQuantity : line.qcPassed))
      ) {
        return failure(409, 'CONFLICT', 'Failed units can only be accepted when a seller fault is confirmed')
      }
      let units = 0
      let goodsVnd = 0
      for (const entry of accepted) {
        entry.line.acceptedQuantity = entry.units ?? 0
        units += entry.line.acceptedQuantity
        goodsVnd += entry.line.acceptedQuantity * entry.line.allocatedUnitPaidVnd
      }
      const shippingVnd =
        sellerFault && units > 0 ? (deps.orders.orders.get(item.orderId)?.snapshot.shippingFeeVnd ?? 0) : 0
      const amountVnd = goodsVnd + shippingVnd
      item.decidedAt = at
      item.sellerFault = sellerFault
      item.updatedAt = at
      item.refund =
        amountVnd > 0
          ? {
              amountVnd,
              goodsVnd,
              shippingVnd,
              status: 'PENDING',
              proposedBy: caller.name,
              requiredApproval: amountVnd > 500000 ? 'OPS_FINANCE' : 'SUPPORT_LEAD',
              sellerErrorConfirmed: sellerFault,
            }
          : null
      if (units === 0) {
        item.status = 'REJECTED'
        item.rejectionNote = typeof body.note === 'string' && body.note ? body.note : 'No units accepted after inspection'
      }
      item.history.push({ at, type: 'REFUND_DECIDED', actor: caller.name })
      return ok(backofficeView(item), 'Refund decision saved', 201)
    }

    // 3c. Disburse Refund
    if (action === 'refund') {
      if (!item.refund) {
        return failure(400, 'NO_REFUND_PROPOSED', 'No refund has been proposed for this return')
      }
      if (item.status === 'REFUNDED') {
        return ok(backofficeView(item), 'Already refunded')
      }
      if (!item.decidedAt) {
        return failure(409, 'CONFLICT', 'Record the refund decision first')
      }

      const amountVnd = item.refund.amountVnd
      const approval = [...deps.returns.approvals.values()].find(
        (a) =>
          a.requestType === 'RETURN_REFUND' &&
          a.rmaId === item.returnId &&
          a.amountVnd === amountVnd &&
          a.status === 'APPROVED'
      )
      if (amountVnd > 500000) {
        if (!approval) {
          return failure(
            409,
            'APPROVAL_REQUIRED',
            'Refund exceeds 500,000 VND threshold and requires Maker-Checker approval.'
          )
        }
      }

      if (approval) approval.status = 'EXECUTED'
      item.status = 'REFUNDED'
      item.refund.status = 'COMPLETED'
      item.updatedAt = at
      item.history.push({ at, type: 'REFUNDED', actor: caller.name })
      return ok(backofficeView(item), 'Refund disbursed successfully')
    }

    // 3d. Request Approval
    if (action === 'request-approval') {
      if (!item.refund) {
        return failure(400, 'NO_REFUND_PROPOSED', 'No refund proposed to approve')
      }
      deps.returns.counter += 1
      const id = `APP-${String(deps.returns.counter).padStart(3, '0')}`
      const approval: MockApprovalRecord = {
        id,
        rmaId: item.returnId,
        makerUserId: caller.name,
        referenceId: item.returnId,
        requestType: 'RETURN_REFUND',
        amountVnd: item.refund.amountVnd,
        status: 'PENDING',
        reason: typeof body.reason === 'string' ? body.reason : 'Refund above threshold',
        createdAt: at,
        updatedAt: at,
      }
      deps.returns.approvals.set(id, approval)
      item.history.push({ at, type: 'APPROVAL_REQUESTED', actor: caller.name })
      return ok(approval, 'Approval requested successfully', 201)
    }

    // 3e. Reject
    if (action === 'reject') {
      const note = typeof body.note === 'string' ? body.note : 'Rejected by staff'
      item.status = 'REJECTED'
      item.rejectionNote = note
      item.refund = null
      item.updatedAt = at
      item.history.push({ at, type: 'REJECTED', actor: caller.name })
      return ok(backofficeView(item), 'Return rejected successfully')
    }

    // 3f. Exchange
    if (action === 'exchange') {
      const newOrderId = `O-EXCH-${deps.returns.counter + 1}`
      item.linkedOrderId = newOrderId
      item.decidedAt = at
      item.refund = null
      item.history.push({ at, type: 'EXCHANGE_LINKED', actor: caller.name })
      return ok(backofficeView(item), `Exchange order ${newOrderId} linked successfully`)
    }
  }

  // 4. List Approvals
  if (isListApprovals) {
    if (deps.returns.approvals.size === 0) {
      deps.returns.approvals.set('APP-2026-001', {
        id: 'APP-2026-001',
        rmaId: 'RMA-2026-0099',
        makerUserId: 'support.lead@commercelab.vn',
        requestType: 'REFUND',
        amountVnd: 1250000,
        status: 'PENDING',
        reason: 'Hoàn tiền trả hàng RMA-2026-0099 lỗi đường may (vượt hạn mức 500k)',
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        updatedAt: new Date(Date.now() - 3600000).toISOString(),
      })
      deps.returns.approvals.set('APP-2026-002', {
        id: 'APP-2026-002',
        rmaId: 'ADJ-2026-0042',
        makerUserId: 'Warehouse Manager All',
        requestType: 'STOCK_ADJUSTMENT',
        amountVnd: 2800000,
        status: 'PENDING',
        reason: 'Điều chỉnh giảm 6 balo kiểm kê hư hỏng (Maker là tài khoản đang đăng nhập để kiểm tra P10)',
        createdAt: new Date(Date.now() - 1800000).toISOString(),
        updatedAt: new Date(Date.now() - 1800000).toISOString(),
      })
    }
    let list = [...deps.returns.approvals.values()].reverse()
    const statusFilter = request.query?.status
    if (statusFilter && statusFilter !== 'ALL') {
      list = list.filter((a) => a.status === statusFilter)
    }
    return ok(list, 'Approvals retrieved successfully')
  }

  // 5. Decide Approval
  if (isDecideApproval) {
    const approvalId = decodeURIComponent(isDecideApproval[1])
    const approval = deps.returns.approvals.get(approvalId)
    if (!approval) {
      return failure(404, 'APPROVAL_NOT_FOUND', `Approval ${approvalId} not found`)
    }

    // Enforce Maker != Checker (P10)
    if (approval.makerUserId === caller.name) {
      return failure(403, 'MAKER_CHECKER_SELF_APPROVAL', 'Maker and checker cannot be the same user')
    }

    const body =
      request.body !== null && typeof request.body === 'object'
        ? (request.body as Record<string, unknown>)
        : {}

    const action = body.action === 'APPROVE' ? 'APPROVED' : 'REJECTED'
    const at = isoTime(deps.now())

    approval.status = action
    approval.checkerUserId = caller.name
    approval.checkerRole = caller.roles[0] || 'SUPPORT_LEAD'
    approval.decisionNote = typeof body.note === 'string' ? body.note : ''
    approval.updatedAt = at

    return ok(approval, `Approval ${action.toLowerCase()} successfully`)
  }

  return null
}

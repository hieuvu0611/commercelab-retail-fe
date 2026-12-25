import type { MockRequest, MockResponse } from '@/auth/mock-api'
import { holdsAny } from '@/configs/admin-access'
import { REPLENISHMENT_APPROVER_ROLES } from '@/configs/admin-actions'
import { getMockInventoryState, type MockInventoryState } from '@/inventory/mock-inventory'
import { LOW_STOCK_THRESHOLD } from '@/types/inventory'
import type { LowStockItem, PurchaseOrder, ReplenishmentRequest } from '@/types/procurement'
import { handleProcurementMock, withApiPrefix } from './mock-procurement'
import { getMockProcurementState, type MockProcurementState } from './mock-procurement-state'

const BASE = '/api/v1/admin/procurement'
const REQUESTS = `${BASE}/replenishment-requests`

const ok = (data: unknown, message = 'OK', status = 200): MockResponse => ({
  status,
  body: { message, data, status },
})

const failure = (status: number, code: string, message: string): MockResponse => ({
  status,
  body: { message, code, status },
})

const isOpen = (request: ReplenishmentRequest) => request.status === 'PENDING' || request.status === 'APPROVED'

const openRequestFor = (state: MockProcurementState, warehouseId: string, skuId: string) =>
  [...state.replenishments.values()].find(
    (request) => request.warehouseId === warehouseId && request.skuId === skuId && isOpen(request)
  )

function lowStock(state: MockProcurementState, inventory: MockInventoryState, warehouseId: string): LowStockItem[] {
  return [...inventory.buckets]
    .filter(([key]) => key.startsWith(`${warehouseId}|`))
    .map(([key, buckets]) => {
      const skuId = key.slice(warehouseId.length + 1)
      const custom = state.reorderLevels.get(key)
      const open = openRequestFor(state, warehouseId, skuId)
      return {
        skuId,
        warehouseId,
        available: buckets.available,
        reorderLevel: custom ?? LOW_STOCK_THRESHOLD,
        customLevel: custom !== undefined,
        openRequestId: open?.requestId,
        openRequestStatus: open?.status,
      }
    })
    .filter((item) => item.available <= item.reorderLevel)
    .sort((a, b) => a.skuId.localeCompare(b.skuId))
}

export function handleReplenishmentMock(
  request: MockRequest,
  userId: string | null,
  state: MockProcurementState = getMockProcurementState(),
  inventory: MockInventoryState = getMockInventoryState(),
  roles: readonly string[] = []
): MockResponse | null {
  const { method } = request
  const path = withApiPrefix(request.path)
  if (![`${BASE}/low-stock`, `${BASE}/reorder-levels`, REQUESTS].some((prefix) => path.startsWith(prefix))) return null
  if (!userId) return failure(401, 'UNAUTHORIZED', 'A valid access token is required')

  const body = (typeof request.body === 'object' && request.body !== null ? request.body : {}) as Record<string, unknown>
  const warehouseId = String(request.query?.warehouseId ?? body.warehouseId ?? '')
  const skuId = String(body.skuId ?? '')
  const hasStock = inventory.buckets.has(`${warehouseId}|${skuId}`)
  const unknownSku = () => failure(404, 'SKU_NOT_FOUND', 'No stock record for this SKU in this warehouse')

  if (method === 'GET' && path === `${BASE}/low-stock`) return ok(lowStock(state, inventory, warehouseId))

  if (method === 'PUT' && path === `${BASE}/reorder-levels`) {
    if (!hasStock) return unknownSku()
    state.reorderLevels.set(`${warehouseId}|${skuId}`, Number(body.reorderLevel))
    return ok(body, 'Reorder level saved')
  }

  if (method === 'GET' && path === REQUESTS) {
    return ok(
      [...state.replenishments.values()]
        .filter((item) => !warehouseId || item.warehouseId === warehouseId)
        .reverse()
    )
  }

  if (method === 'POST' && path === REQUESTS) {
    if (!hasStock) return unknownSku()
    if (openRequestFor(state, warehouseId, skuId))
      return failure(409, 'REPLENISHMENT_ALREADY_OPEN', 'An open replenishment request already exists')
    const now = new Date().toISOString()
    const created: ReplenishmentRequest = {
      requestId: `RR-${state.replenishments.size + 1}`,
      warehouseId,
      skuId,
      quantity: Number(body.quantity),
      reason: String(body.reason ?? ''),
      status: 'PENDING',
      requestedBy: userId,
      createdAt: now,
      updatedAt: now,
    }
    state.replenishments.set(created.requestId, created)
    return ok(created, 'Replenishment request raised', 201)
  }

  const match = path.match(/\/replenishment-requests\/([^/]+)\/(approve|reject|purchase-order|cancel)$/)
  if (method !== 'POST' || !match) return null
  const [, requestId, action] = match
  const current = state.replenishments.get(requestId)
  if (!current) return failure(404, 'REPLENISHMENT_NOT_FOUND', 'Replenishment request not found')
  const save = (changes: Partial<ReplenishmentRequest>) => {
    const next = { ...current, ...changes, updatedAt: new Date().toISOString() }
    state.replenishments.set(requestId, next)
    return next
  }

  if (action === 'purchase-order') {
    if (current.status !== 'APPROVED')
      return failure(409, 'INVALID_REPLENISHMENT_STATE', 'Only an approved request can be ordered')
    const created = handleProcurementMock(
      {
        method: 'POST',
        path: `${BASE}/orders`,
        body: {
          supplierId: body.supplierId,
          warehouseId: current.warehouseId,
          notes: body.notes,
          lines: [{ skuId: current.skuId, orderedQty: current.quantity, unitCostVnd: Number(body.unitCostVnd) }],
        },
      },
      userId,
      state
    )!
    if (created.status !== 201) return created
    const order = (created.body as { data: PurchaseOrder }).data
    order.replenishmentRequestId = requestId
    const { poId } = order
    return ok(save({ status: 'ORDERED', poId }), 'Purchase order created', 201)
  }

  if (action === 'cancel') {
    if (current.requestedBy !== userId && !holdsAny(roles, REPLENISHMENT_APPROVER_ROLES))
      return failure(403, 'REPLENISHMENT_CANCEL_FORBIDDEN', 'Only the requester or an approver can cancel this request')
    if (!isOpen(current)) return failure(409, 'INVALID_REPLENISHMENT_STATE', 'Only an open request can be cancelled')
    return ok(
      save({
        status: 'CANCELLED',
        cancelledBy: userId,
        cancelledAt: new Date().toISOString(),
        cancellationReason: String(body.reason ?? ''),
      })
    )
  }

  if (current.requestedBy === userId)
    return failure(403, 'MAKER_CHECKER_VIOLATION', 'The requester cannot decide their own request (P10)')
  if (current.status !== 'PENDING')
    return failure(409, 'INVALID_REPLENISHMENT_STATE', 'The request was already decided')
  return ok(
    save({
      status: action === 'approve' ? 'APPROVED' : 'REJECTED',
      decidedBy: userId,
      decidedAt: new Date().toISOString(),
      decisionNote: String(body.note ?? ''),
    })
  )
}

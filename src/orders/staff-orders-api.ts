import { backofficeApi, storefrontApi } from '@/services/api/clients'
import type { OrderStatus, StaffOrderDetail } from '@/types/order'
import { toStaffOrderDetail, toStaffOrderRow } from './adapters'

// Backoffice order read APIs (P5-T10), for staff with an order role.
export const STAFF_ORDERS_KEY = ['staff-orders'] as const
export const staffOrderKey = (orderId: string) => ['staff-order', orderId] as const

export interface StaffOrderQuery {
  status: OrderStatus | ''
  page: number
  limit: number
}

export async function listStaffOrders(query: StaffOrderQuery) {
  const { data, metadata } = await storefrontApi.get<unknown[]>('/admin/orders', {
    params: {
      ...(query.status && { status: query.status }),
      page: query.page,
      limit: query.limit,
    },
  })
  return {
    items: (data ?? []).map(toStaffOrderRow),
    total: metadata?.total ?? data?.length ?? 0,
    pageCount: metadata?.pageCount ?? 1,
  }
}

export async function getStaffOrder(orderId: string): Promise<StaffOrderDetail> {
  const { data } = await storefrontApi.get<unknown>(`/admin/orders/${encodeURIComponent(orderId)}`)
  return toStaffOrderDetail(data)
}

export const STAFF_CANCEL_REASONS = [
  { code: 'CUSTOMER_REQUEST', label: 'Customer asked to cancel' },
  { code: 'CUSTOMER_REFUSED', label: 'Customer refused or absent' },
  { code: 'SELLER_FAULT', label: 'Seller fault' },
  { code: 'STOCK_SHORTAGE', label: 'Stock shortage' },
] as const
export type StaffCancelReason = (typeof STAFF_CANCEL_REASONS)[number]['code']

const quiet = { skipUnauthorizedHandler: true } as const

export async function cancelOrderByStaff(
  orderId: string,
  input: { reasonCode: StaffCancelReason; note: string }
): Promise<void> {
  await storefrontApi.post<unknown>(`/admin/orders/${encodeURIComponent(orderId)}/cancel`, input, quiet)
}

export async function openUndeliveredRefund(
  orderId: string,
  input: { shipmentId: string; sellerFault: boolean }
): Promise<{ returnId: string }> {
  const { data } = await backofficeApi.post<{ returnId: string }>(
    `/backoffice/orders/${encodeURIComponent(orderId)}/undelivered-refunds`,
    input,
    quiet
  )
  return { returnId: data.returnId }
}

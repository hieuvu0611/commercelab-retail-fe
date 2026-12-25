import { holdsAny } from '@/configs/admin-access'
import type { ApprovalRecord } from '@/types/returns'

export const RETURN_SUPPORT_ROLES = [
  'CSKH',
  'SUPPORT_AGENT',
  'SUPPORT_STAFF',
  'SUPPORT_LEAD',
  'OPS_MGR',
  'ADMIN',
] as const
export const RETURN_WAREHOUSE_ROLES = ['WAREHOUSE_STAFF', 'WAREHOUSE_MGR', 'OPS_MGR', 'ADMIN'] as const
export const RETURN_REFUND_ROLES = [
  'SUPPORT_LEAD',
  'FINANCE',
  'FINANCE_STAFF',
  'FINANCE_MGR',
  'OPS_MGR',
  'ADMIN',
] as const

export const CASE_OPENING_ROLES = [
  'CSKH',
  'SUPPORT_AGENT',
  'SUPPORT_STAFF',
  'SUPPORT_LEAD',
  'WAREHOUSE_STAFF',
  'WAREHOUSE_MGR',
  'DELIVERY_COORD',
  'FINANCE',
  'FINANCE_STAFF',
  'FINANCE_MGR',
  'OPS_MGR',
  'ADMIN',
] as const

export const CASE_OWNERSHIP_ROLES = [
  'SUPPORT_LEAD',
  'WAREHOUSE_MGR',
  'FINANCE_MGR',
  'OPS_MGR',
  'ADMIN',
] as const

export const STOCK_HANDLING_ROLES = ['WAREHOUSE_STAFF', 'WAREHOUSE_MGR', 'ADMIN'] as const

export const PURCHASE_CREATOR_ROLES = [
  'PROCUREMENT',
  'PROCUREMENT_MGR',
  'WAREHOUSE_MGR',
  'OPS_MGR',
  'ADMIN',
] as const

export const REPLENISHMENT_RAISER_ROLES = [...PURCHASE_CREATOR_ROLES, 'WAREHOUSE_STAFF'] as const

export const REPLENISHMENT_APPROVER_ROLES = [
  'PROCUREMENT_MGR',
  'OPS_MGR',
  'OPS_DIRECTOR',
  'FINANCE_MGR',
  'ADMIN',
] as const

export const RECONCILIATION_APPROVER_ROLES = ['FINANCE_MGR', 'OPS_MGR', 'ADMIN'] as const

export const ANALYTICS_SYNC_ROLES = [
  'SUPPORT_LEAD',
  'WAREHOUSE_MGR',
  'FINANCE',
  'FINANCE_MGR',
  'OPS_MGR',
  'ADMIN',
] as const

const REFUND_LEAD_LIMIT_VND = 500_000
const ADJUSTMENT_WAREHOUSE_LIMIT_UNITS = 5
const ADJUSTMENT_WAREHOUSE_LIMIT_VND = 2_000_000
const PURCHASE_MANAGER_LIMIT_VND = 20_000_000

const APPROVAL_ROUTE_ROLES = [
  'SUPPORT_LEAD',
  'WAREHOUSE_MGR',
  'FINANCE_MGR',
  'PROCUREMENT_MGR',
  'OPS_MGR',
  'ADMIN',
] as const

type ApprovalFacts = Pick<ApprovalRecord, 'requestType' | 'amountVnd' | 'quantityDiff'>

export function purchaseApproverRoles(totalAmountVnd: number): readonly string[] {
  const directors = ['OPS_DIRECTOR', 'OPS_MGR', 'FINANCE_MGR', 'ADMIN']
  return totalAmountVnd <= PURCHASE_MANAGER_LIMIT_VND ? ['PROCUREMENT_MGR', ...directors] : directors
}

function authorityFor({ requestType, amountVnd, quantityDiff = 0 }: ApprovalFacts): readonly string[] {
  if (requestType === 'RETURN_REFUND' || requestType === 'EXCEPTION_REFUND') {
    const managers = ['OPS_MGR', 'FINANCE_MGR', 'ADMIN']
    return amountVnd <= REFUND_LEAD_LIMIT_VND ? ['CSKH_LEAD', 'SUPPORT_LEAD', ...managers] : managers
  }
  if (requestType === 'STOCK_ADJUSTMENT') {
    const isWithinWarehouseLimit =
      Math.abs(quantityDiff) <= ADJUSTMENT_WAREHOUSE_LIMIT_UNITS && amountVnd <= ADJUSTMENT_WAREHOUSE_LIMIT_VND
    return isWithinWarehouseLimit
      ? ['WAREHOUSE_MGR', 'SUPPLY_CHAIN_MGR', 'OPS_MGR', 'ADMIN']
      : ['SUPPLY_CHAIN_MGR', 'OPS_MGR', 'FINANCE_MGR', 'ADMIN']
  }
  if (requestType === 'PURCHASE_ORDER') return purchaseApproverRoles(amountVnd)
  return APPROVAL_ROUTE_ROLES
}

export const canDecideApproval = (held: readonly string[], approval: ApprovalFacts): boolean =>
  holdsAny(held, APPROVAL_ROUTE_ROLES) && holdsAny(held, authorityFor(approval))

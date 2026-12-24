import { AUDIT_READER_ROLES } from '@/audit/audit-api'
import { SHIPMENT_ROLES } from '@/fulfillment/shipment-state'
import { ADMIN_HOME, ADMIN_NAV } from '@/configs/navigation'
import { ORDER_VIEW_ROLES } from '@/orders/staff-roles'
import { POS_ROLES } from '@/pos/types'

export const METRICS_ROLES = [
  'SUPPORT_LEAD',
  'WAREHOUSE_MGR',
  'WAREHOUSE_STAFF',
  'FINANCE',
  'FINANCE_MGR',
  'OPS_MGR',
  'PRODUCT_STAFF',
  'MARKETING',
  'PROCUREMENT',
  'DELIVERY_COORD',
  'ADMIN',
] as const

export const ANALYTICS_ROLES = [
  'OPS_MGR',
  'FINANCE',
  'FINANCE_MGR',
  'SUPPORT_LEAD',
  'WAREHOUSE_MGR',
  'MARKETING',
  'ADMIN',
] as const

export const RETURN_STAFF_ROLES = [
  'SUPPORT_AGENT',
  'SUPPORT_LEAD',
  'SUPPORT_STAFF',
  'WAREHOUSE_STAFF',
  'WAREHOUSE_MGR',
  'FINANCE',
  'FINANCE_STAFF',
  'FINANCE_MGR',
  'OPS_MGR',
  'ADMIN',
] as const

export const EXCEPTION_CASE_ROLES = [
  'CSKH',
  'CSKH_LEAD',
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

export const MARKETING_ROLES = ['MARKETING', 'OPS_MGR', 'SUPER_ADMIN'] as const

export const WAREHOUSE_ROLES = ['WAREHOUSE_MGR', 'WAREHOUSE_STAFF'] as const

export const WAREHOUSE_OPS_ROLES = ['WAREHOUSE_MGR', 'WAREHOUSE_STAFF', 'OPS_MGR', 'ADMIN'] as const

export const ADJUSTMENT_ROLES = [
  'WAREHOUSE_MGR',
  'SUPPLY_CHAIN_MGR',
  'OPS_MGR',
  'FINANCE_MGR',
  'ADMIN',
] as const

export const PURCHASE_APPROVER_ROLES = [
  'PROCUREMENT_MGR',
  'OPS_DIRECTOR',
  'OPS_MGR',
  'FINANCE_MGR',
  'ADMIN',
] as const

export const PROCUREMENT_ROLES = [
  'PROCUREMENT',
  'PROCUREMENT_MGR',
  'WAREHOUSE_MGR',
  'WAREHOUSE_STAFF',
  'OPS_DIRECTOR',
  'OPS_MGR',
  'FINANCE_MGR',
  'ADMIN',
] as const

export const FINANCE_ROLES = ['FINANCE', 'FINANCE_MGR', 'OPS_MGR', 'OPS_DIRECTOR', 'ADMIN'] as const

export const APPROVAL_ROLES = [
  'CSKH',
  'CSKH_LEAD',
  'SUPPORT_AGENT',
  'SUPPORT_STAFF',
  'SUPPORT_LEAD',
  'WAREHOUSE_MGR',
  'FINANCE',
  'FINANCE_MGR',
  'PROCUREMENT',
  'PROCUREMENT_MGR',
  'OPS_MGR',
  'ADMIN',
] as const

export const PRODUCT_ROLES = ['PRODUCT_STAFF'] as const
export const PRICING_ROLES = ['MARKETING'] as const
export const USER_ADMIN_ROLES = ['ACCESS_ADMIN', 'OPS_MGR'] as const
export const RELIABILITY_ROLES = ['OPS_MGR', 'ACCESS_ADMIN'] as const

interface AdminPage {
  href: string
  roles: readonly string[]
}

export const INVENTORY_PAGES: readonly AdminPage[] = [
  { href: '/admin/inventory', roles: WAREHOUSE_ROLES },
  { href: '/admin/inventory/transfers', roles: WAREHOUSE_ROLES },
  { href: '/admin/inventory/receiving', roles: WAREHOUSE_OPS_ROLES },
  { href: '/admin/inventory/supplier-returns', roles: WAREHOUSE_OPS_ROLES },
  { href: '/admin/inventory/stocktakes', roles: WAREHOUSE_OPS_ROLES },
  { href: '/admin/inventory/adjustments', roles: ADJUSTMENT_ROLES },
]

const SECTION_PAGES: Record<string, readonly AdminPage[]> = {
  '/admin/inventory': INVENTORY_PAGES,
}

const PAGE_ROLES: Record<string, readonly string[]> = {
  '/admin': METRICS_ROLES,
  '/admin/analytics': ANALYTICS_ROLES,
  '/admin/orders': ORDER_VIEW_ROLES,
  '/admin/pos': POS_ROLES,
  '/admin/returns': RETURN_STAFF_ROLES,
  '/admin/cases': EXCEPTION_CASE_ROLES,
  '/admin/catalog/products': PRODUCT_ROLES,
  '/admin/catalog/categories': PRODUCT_ROLES,
  '/admin/catalog/prices': PRICING_ROLES,
  '/admin/marketing/vouchers': PRICING_ROLES,
  '/admin/marketing/campaigns': MARKETING_ROLES,
  '/admin/purchasing': PROCUREMENT_ROLES,
  '/admin/shipments': SHIPMENT_ROLES,
  '/admin/ledger': FINANCE_ROLES,
  '/admin/approvals': APPROVAL_ROLES,
  '/admin/users': USER_ADMIN_ROLES,
  '/admin/reliability': RELIABILITY_ROLES,
  '/admin/audit-log': AUDIT_READER_ROLES,
}

export const holdsAny = (held: readonly string[], allowed: readonly string[]): boolean =>
  held.some((role) => allowed.includes(role))

export function reachableHref(section: string, roles: readonly string[]): string | null {
  const pages = SECTION_PAGES[section] ?? [{ href: section, roles: PAGE_ROLES[section] ?? [] }]
  return pages.find((page) => holdsAny(roles, page.roles))?.href ?? null
}

export function landingPathFor(roles: readonly string[]): string {
  const first = ADMIN_NAV.flatMap((group) => group.links)
    .map((link) => reachableHref(link.href, roles))
    .find((href) => href !== null)
  return first ?? ADMIN_HOME
}

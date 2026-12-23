import { backofficeApi } from '@/services/api/clients'

export const AUDIT_READER_ROLES = [
  'SUPPORT_LEAD',
  'WAREHOUSE_MGR',
  'FINANCE_MGR',
  'OPS_MGR',
  'ACCESS_ADMIN',
] as const

export const AUDIT_SOURCES = [
  { value: 'IAM', label: 'Accounts' },
  { value: 'APPROVAL', label: 'Approvals' },
  { value: 'RETURNS', label: 'Returns' },
  { value: 'CASES', label: 'Exception cases' },
] as const

export const AUDIT_PAGE_SIZE = 25

export interface AuditEntry {
  id: string
  source: string
  event: string
  actorUserId: string
  targetId: string
  outcome: string
  reason: string
  at: string
}

export interface AuditFilters {
  source: string
  actorId: string
  event: string
  from: string
  to: string
}

export interface AuditPage {
  items: AuditEntry[]
  total: number
  pageCount: number
}

function startOfDay(day: string, daysLater = 0): string | undefined {
  const [year, month, date] = day.split('-').map(Number)
  const start = new Date(year, month - 1, date + daysLater)
  return Number.isNaN(start.getTime()) ? undefined : start.toISOString()
}

export async function fetchAuditPage(filters: AuditFilters, page: number): Promise<AuditPage> {
  const from = filters.from ? startOfDay(filters.from) : undefined
  const to = filters.to ? startOfDay(filters.to, 1) : undefined
  const { data, metadata } = await backofficeApi.get<AuditEntry[]>('/backoffice/audit-logs', {
    params: {
      source: filters.source,
      ...(filters.actorId && { actorId: filters.actorId }),
      ...(filters.event && { event: filters.event }),
      ...(from && { from }),
      ...(to && { to }),
      page,
      limit: AUDIT_PAGE_SIZE,
    },
  })
  return {
    items: data,
    total: metadata?.total ?? data.length,
    pageCount: metadata?.pageCount ?? 1,
  }
}

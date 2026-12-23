import type { MockRequest, MockResponse } from '@/auth/mock-api'
import { AUDIT_READER_ROLES, type AuditEntry } from './audit-api'

const MOCK_ENTRIES: readonly AuditEntry[] = [
  {
    id: 'IAM-2',
    source: 'IAM',
    event: 'PASSWORD_CHANGED',
    actorUserId: 'staff-admin',
    targetId: 'staff-admin',
    outcome: 'SUCCESS',
    reason: '',
    at: '2026-12-01T09:00:00Z',
  },
  {
    id: 'IAM-1',
    source: 'IAM',
    event: 'LOGIN_SUCCESS',
    actorUserId: 'staff-admin',
    targetId: 'staff-admin',
    outcome: 'SUCCESS',
    reason: '',
    at: '2026-12-01T08:00:00Z',
  },
  {
    id: 'APP-1',
    source: 'APPROVAL',
    event: 'APPROVAL_APPROVED',
    actorUserId: 'lead-binh',
    targetId: 'RMA-1',
    outcome: 'SUCCESS',
    reason: 'Checked the damage photo',
    at: '2026-12-01T07:00:00Z',
  },
  {
    id: 'CASE-SC11-001-1',
    source: 'CASES',
    event: 'CASE_UPDATE',
    actorUserId: 'ops-lead',
    targetId: 'CASE-SC11-001',
    outcome: 'SUCCESS',
    reason: 'Assigned to finance-an within 30-minute SLA',
    at: '2026-12-01T06:00:00Z',
  },
]

export function handleAuditMock(request: MockRequest, roles: string[] | null): MockResponse | null {
  if (request.method !== 'GET' || request.path !== '/backoffice/audit-logs') return null
  const refuse = (status: number, code: string): MockResponse => ({
    status,
    body: { code, message: code, status },
  })
  if (!roles) return refuse(401, 'UNAUTHORIZED')
  if (!AUDIT_READER_ROLES.some((role) => roles.includes(role))) return refuse(403, 'FORBIDDEN')

  const { source = 'IAM', actorId, event, from, to, page = '1', limit = '25' } = request.query ?? {}
  const matching = MOCK_ENTRIES.filter(
    (entry) =>
      entry.source === source &&
      (!actorId || entry.actorUserId === actorId || entry.targetId === actorId) &&
      (!event || entry.event === event) &&
      (!from || Date.parse(entry.at) >= Date.parse(from)) &&
      (!to || Date.parse(entry.at) < Date.parse(to))
  )
  const size = Number(limit)
  const start = (Number(page) - 1) * size
  return {
    status: 200,
    body: {
      message: 'Audit logs retrieved successfully',
      data: matching.slice(start, start + size),
      metadata: {
        total: matching.length,
        page: Number(page),
        pageCount: Math.ceil(matching.length / size),
        limit: size,
      },
    },
  }
}

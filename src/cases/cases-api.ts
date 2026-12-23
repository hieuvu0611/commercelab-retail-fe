import { backofficeApi } from '@/services/api/clients'
import { isHttpUrl } from './evidence'
import type { ExceptionCase } from './types'

export const CASES_KEY = ['exception-cases'] as const
export const caseDetailKey = (id: string) => ['exception-case', id] as const

const quiet = { skipUnauthorizedHandler: true } as const

const mockCases: Map<string, ExceptionCase> = new Map()

function isMockMode(): boolean {
  return process.env.NEXT_PUBLIC_MOCK_MODE === 'true'
}

function getMockCases(): Map<string, ExceptionCase> {
  if (mockCases.size === 0) {
    const now = Date.now()
    const sc11: ExceptionCase = {
      caseId: 'CASE-SC11-001',
      referenceId: 'O-001',
      category: 'SETTLEMENT_MISMATCH',
      status: 'ASSIGNED_IN_PROGRESS',
      ownerId: 'finance-an',
      slaFirstAssignDueAt: new Date(now - 10 * 60 * 1000).toISOString(),
      nextActionDeadline: new Date(now + 90 * 60 * 1000).toISOString(),
      summary: 'T+1 settlement for order O-001: expected VND 653,400, received VND 650,000, short by VND 3,400 (SC11)',
      createdAt: new Date(now - 40 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 10 * 60 * 1000).toISOString(),
      timeline: [
        {
          at: new Date(now - 40 * 60 * 1000).toISOString(),
          actor: 'LEDGER_RECONCILIATION_ENGINE',
          action: 'Opened a case automatically for a VND 3,400 settlement mismatch (I06)',
          evidenceUrl: 'https://commerce-lab-retail-assets.s3.ap-southeast-1.amazonaws.com/settlements/2026-10-26.csv',
        },
      ],
    }
    const sc09: ExceptionCase = {
      caseId: 'CASE-SC09-001',
      referenceId: 'PO-202611-001',
      category: 'RECEIVING_SHORTAGE',
      status: 'OPEN_UNASSIGNED',
      ownerId: null,
      slaFirstAssignDueAt: new Date(now + 20 * 60 * 1000).toISOString(),
      nextActionDeadline: new Date(now + 60 * 60 * 1000).toISOString(),
      summary: 'Receiving PO-202611-001: 2 City backpacks missing and 1 with a torn seal (SC09)',
      createdAt: new Date(now - 10 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 10 * 60 * 1000).toISOString(),
      timeline: [
        {
          at: new Date(now - 10 * 60 * 1000).toISOString(),
          actor: 'warehouse-qc',
          action: 'Recorded the short delivery and opened an exception case',
          evidenceUrl: 'https://commerce-lab-retail-assets.s3.ap-southeast-1.amazonaws.com/receiving/po-001-damage.jpg',
        },
      ],
    }
    mockCases.set(sc11.caseId, sc11)
    mockCases.set(sc09.caseId, sc09)
  }
  return mockCases
}

export async function listExceptionCases(filters?: {
  status?: string
  category?: string
  ownerId?: string
}): Promise<ExceptionCase[]> {
  if (isMockMode()) {
    const cases = Array.from(getMockCases().values())
    let result = [...cases]
    if (filters?.status) result = result.filter((c) => c.status === filters.status)
    if (filters?.category) result = result.filter((c) => c.category === filters.category)
    if (filters?.ownerId) result = result.filter((c) => c.ownerId === filters.ownerId)
    return result
  }

  const { data } = await backofficeApi.get<ExceptionCase[]>('/backoffice/exception-cases', {
    ...quiet,
    params: filters,
  })
  return data ?? []
}

export async function getExceptionCase(caseId: string): Promise<ExceptionCase> {
  if (isMockMode()) {
    const item = getMockCases().get(caseId)
    if (!item) throw new Error(`Case ${caseId} not found`)
    return item
  }

  const { data } = await backofficeApi.get<ExceptionCase>(
    `/backoffice/exception-cases/${encodeURIComponent(caseId)}`,
    quiet
  )
  return data!
}

export async function assignExceptionCase(caseId: string, ownerId: string): Promise<ExceptionCase> {
  if (isMockMode()) {
    const item = getMockCases().get(caseId)
    if (!item) throw new Error(`Case ${caseId} not found`)
    item.ownerId = ownerId
    item.status = 'ASSIGNED_IN_PROGRESS'
    item.timeline.push({
      at: new Date().toISOString(),
      actor: 'staff-lead',
      action: `Assigned the case to ${ownerId}`,
    })
    return item
  }

  const { data } = await backofficeApi.post<ExceptionCase>(
    `/backoffice/exception-cases/${encodeURIComponent(caseId)}/assign`,
    { ownerId },
    quiet
  )
  return data!
}

export async function addCaseNote(
  caseId: string,
  note: string,
  evidenceUrl?: string
): Promise<ExceptionCase> {
  if (isMockMode()) {
    const item = getMockCases().get(caseId)
    if (!item) throw new Error(`Case ${caseId} not found`)
    if (evidenceUrl && !isHttpUrl(evidenceUrl)) throw new Error('evidenceUrl must be an http or https link')
    item.timeline.push({ at: new Date().toISOString(), actor: 'staff-lead', action: note, evidenceUrl })
    return item
  }

  const { data } = await backofficeApi.post<ExceptionCase>(
    `/backoffice/exception-cases/${encodeURIComponent(caseId)}/timeline`,
    { action: note, evidenceUrl },
    quiet
  )
  return data!
}

export async function resolveExceptionCase(
  caseId: string,
  evidence: string,
  note?: string
): Promise<ExceptionCase> {
  if (isMockMode()) {
    const item = getMockCases().get(caseId)
    if (!item) throw new Error(`Case ${caseId} not found`)
    item.status = 'RESOLVED_WITH_EVIDENCE'
    item.resolutionEvidence = evidence || note
    item.timeline.push({
      at: new Date().toISOString(),
      actor: 'staff-lead',
      action: `Closed the case with evidence: ${note || evidence}`,
      evidenceUrl: evidence,
      note,
    })
    return item
  }

  const { data } = await backofficeApi.post<ExceptionCase>(
    `/backoffice/exception-cases/${encodeURIComponent(caseId)}/resolve`,
    { evidence, note },
    quiet
  )
  return data!
}

import { storefrontApi } from '@/services/api/clients'
import type {
  BatchMatchSummary,
  JournalEntry,
  LedgerAccount,
  ReconciliationCase,
  ReconciliationOverview,
  ProposeResolutionRequest,
  SettlementBatch,
  SettlementLine,
  SettlementSource,
} from '@/types/finance'
import { toPaged, type Paged } from '@/types/paging'

const quiet = { skipUnauthorizedHandler: true } as const

// React Query keys
export const RECONCILIATION_OVERVIEW_KEY = ['reconciliation-overview'] as const
export const LEDGER_ACCOUNTS_KEY = ['ledger-accounts'] as const
export const JOURNAL_ENTRIES_KEY = ['journal-entries'] as const
export const journalEntriesKey = (referenceId?: string) => ['journal-entries', referenceId] as const
export const SETTLEMENT_BATCHES_KEY = ['settlement-batches'] as const
export const settlementLinesKey = (batchId: string) => ['settlement-lines', batchId] as const
export const DISCREPANCY_CASES_KEY = ['discrepancy-cases'] as const
export const discrepancyCasesKey = (status?: string) => ['discrepancy-cases', status] as const
export const discrepancyCaseKey = (caseId: string) => ['discrepancy-case', caseId] as const

// 1. Overview & Metrics
export async function getReconciliationOverview(): Promise<ReconciliationOverview> {
  const { data } = await storefrontApi.get<ReconciliationOverview>(
    '/admin/ledger/reconciliations/summary',
    quiet
  )
  return (
    data ?? {
      totalBatches: 0,
      reconciledBatches: 0,
      pendingBatches: 0,
      totalLinesProcessed: 0,
      matchedLines: 0,
      openDiscrepancies: 0,
      totalDiscrepancyVnd: 0,
    }
  )
}

// 2. Chart of Accounts
export async function listAccounts(): Promise<LedgerAccount[]> {
  const { data } = await storefrontApi.get<LedgerAccount[]>('/admin/ledger/accounts', quiet)
  return Array.isArray(data) ? data : []
}

// 3. Journal Entries
type JournalEntriesPayload =
  | JournalEntry[]
  | { entries?: JournalEntry[]; total?: number; limit?: number; offset?: number }

export async function listJournalEntries(referenceId?: string, page = 1): Promise<Paged<JournalEntry>> {
  const { data, metadata } = await storefrontApi.get<JournalEntriesPayload>('/admin/ledger/entries', {
    ...quiet,
    params: { referenceId, page },
  })
  if (Array.isArray(data)) return toPaged(data, metadata)
  return toPaged(Array.isArray(data?.entries) ? data.entries : [], metadata)
}

// 4. Settlement Batches & Import
type SettlementBatchesPayload =
  | SettlementBatch[]
  | { batches?: SettlementBatch[]; total?: number; limit?: number; offset?: number }

export async function listSettlementBatches(page = 1): Promise<Paged<SettlementBatch>> {
  const { data, metadata } = await storefrontApi.get<SettlementBatchesPayload>(
    '/admin/ledger/settlements/batches',
    { ...quiet, params: { page } }
  )
  if (Array.isArray(data)) return toPaged(data, metadata)
  return toPaged(Array.isArray(data?.batches) ? data.batches : [], metadata)
}

export async function listSettlementLines(batchId: string): Promise<SettlementLine[]> {
  const { data } = await storefrontApi.get<SettlementLine[]>(
    `/admin/ledger/settlements/batches/${encodeURIComponent(batchId)}/lines`,
    quiet
  )
  return data ?? []
}

export async function importSettlementCsv(payload: {
  source: SettlementSource
  s3Key?: string
  content: string
}): Promise<{ batch: SettlementBatch; alreadyImported: boolean; linesCount: number }> {
  const { data } = await storefrontApi.post<{
    batch: SettlementBatch
    alreadyImported: boolean
    linesCount: number
  }>('/admin/ledger/settlements/import', payload, quiet)
  return data!
}

export async function matchSettlementBatch(batchId: string): Promise<BatchMatchSummary> {
  const { data } = await storefrontApi.post<BatchMatchSummary>(
    `/admin/ledger/settlements/batches/${encodeURIComponent(batchId)}/match`,
    {},
    quiet
  )
  return data!
}

// 5. Discrepancy Cases
export async function listDiscrepancyCases(params?: {
  status?: string
  batchId?: string
}): Promise<ReconciliationCase[]> {
  const { data } = await storefrontApi.get<ReconciliationCase[]>('/admin/ledger/discrepancies', {
    ...quiet,
    params,
  })
  return data ?? []
}

export async function getDiscrepancyCase(caseId: string): Promise<ReconciliationCase> {
  const { data } = await storefrontApi.get<ReconciliationCase>(
    `/admin/ledger/discrepancies/${encodeURIComponent(caseId)}`,
    quiet
  )
  return data!
}

const caseActionPath = (caseId: string, action: 'propose' | 'approve' | 'reject') =>
  `/admin/ledger/discrepancies/${encodeURIComponent(caseId)}/${action}`

export async function proposeResolution(
  caseId: string,
  payload: ProposeResolutionRequest
): Promise<ReconciliationCase> {
  const { data } = await storefrontApi.post<ReconciliationCase>(
    caseActionPath(caseId, 'propose'),
    payload,
    quiet
  )
  return data!
}

export async function approveResolution(
  caseId: string
): Promise<{ case: ReconciliationCase; journalEntry: JournalEntry }> {
  const { data } = await storefrontApi.post<{
    case: ReconciliationCase
    journalEntry: JournalEntry
  }>(caseActionPath(caseId, 'approve'), {}, quiet)
  return data!
}

export async function rejectResolution(caseId: string, notes: string): Promise<ReconciliationCase> {
  const { data } = await storefrontApi.post<ReconciliationCase>(
    caseActionPath(caseId, 'reject'),
    { notes },
    quiet
  )
  return data!
}

'use client'

import { FINANCE_ROLES } from '@/configs/admin-access'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { RefreshCw, UploadCloud } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { formatVnd } from '@/catalog/money'
import {
  DISCREPANCY_CASES_KEY,
  JOURNAL_ENTRIES_KEY,
  LEDGER_ACCOUNTS_KEY,
  RECONCILIATION_OVERVIEW_KEY,
  SETTLEMENT_BATCHES_KEY,
  approveResolution,
  getReconciliationOverview,
  importSettlementCsv,
  listAccounts,
  listDiscrepancyCases,
  listJournalEntries,
  listSettlementBatches,
  listSettlementLines,
  matchSettlementBatch,
  proposeResolution,
  rejectResolution,
  settlementLinesKey,
} from '@/finance/finance-api'
import { useI18n, type MessageKey } from '@/i18n'
import type { ReconciliationCase, SettlementBatch, SettlementSource } from '@/types/finance'
import { FinanceAccountsTab } from './finance-accounts-tab'
import { FinanceBatchesTab } from './finance-batches-tab'
import { FinanceCaseDialog, type CaseAction } from './finance-case-dialog'
import { FinanceCasesTab } from './finance-cases-tab'
import { FinanceImportDialog } from './finance-import-dialog'
import { FinanceJournalTab } from './finance-journal-tab'
import { FinanceLinesDialog } from './finance-lines-dialog'
import { FinanceOverview } from './finance-overview'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'

const CASE_ACTION_MESSAGES: Record<CaseAction['type'], MessageKey> = {
  propose: 'admin.fin.toast.propose',
  approve: 'admin.fin.toast.approve',
  reject: 'admin.fin.toast.reject',
}

function runCaseAction(caseId: string, action: CaseAction): Promise<unknown> {
  switch (action.type) {
    case 'propose':
      return proposeResolution(caseId, action.payload)
    case 'approve':
      return approveResolution(caseId)
    case 'reject':
      return rejectResolution(caseId, action.notes)
  }
}

export function FinanceLedgerAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role={FINANCE_ROLES} what={t('admin.fin.what')}>
      <FinanceLedgerContent />
    </StaffOnly>
  )
}

type TabType = 'discrepancies' | 'batches' | 'ledger' | 'accounts'

function FinanceLedgerContent() {
  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabType>('discrepancies')
  const [selectedBatch, setSelectedBatch] = useState<SettlementBatch | null>(null)
  const [resolvingCase, setResolvingCase] = useState<ReconciliationCase | null>(null)
  const [csvContent, setCsvContent] = useState<string>('')
  const [source, setSource] = useState<SettlementSource>('GATEWAY')
  const [s3Key, setS3Key] = useState<string>('settlements/2026-11-16-vnpay.csv')
  const [isImportOpen, setIsImportOpen] = useState<boolean>(false)
  const [caseFilter, setCaseFilter] = useState<string>('ALL')
  const [ledgerAccountFilter, setLedgerAccountFilter] = useState<string>('ALL')

  // Overview Query
  const { data: overview, refetch: refetchOverview } = useQuery({
    queryKey: RECONCILIATION_OVERVIEW_KEY,
    queryFn: getReconciliationOverview,
  })

  // Discrepancy Cases Query
  const { data: cases = [], isLoading: isLoadingCases } = useQuery({
    queryKey: [...DISCREPANCY_CASES_KEY, caseFilter],
    queryFn: () =>
      listDiscrepancyCases(caseFilter !== 'ALL' ? { status: caseFilter } : undefined),
  })

  // Batches Query
  const [batchPage, setBatchPage] = useState(1)
  const { data: batchResult, isLoading: isLoadingBatches } = useQuery({
    queryKey: [...SETTLEMENT_BATCHES_KEY, batchPage],
    queryFn: () => listSettlementBatches(batchPage),
  })
  const batches = batchResult?.items ?? []
  const batchTotal = batchResult?.total ?? 0

  // Journal Entries Query
  const [entryPage, setEntryPage] = useState(1)
  const { data: entryResult, isLoading: isLoadingEntries } = useQuery({
    queryKey: [...JOURNAL_ENTRIES_KEY, entryPage],
    queryFn: () => listJournalEntries(undefined, entryPage),
  })
  const entries = entryResult?.items ?? []
  const entryTotal = entryResult?.total ?? 0

  // Accounts Query
  const { data: accounts = [], isLoading: isLoadingAccounts } = useQuery({
    queryKey: LEDGER_ACCOUNTS_KEY,
    queryFn: listAccounts,
  })

  // Lines Query for selected batch
  const { data: batchLines = [], isLoading: isLoadingLines } = useQuery({
    queryKey: settlementLinesKey(selectedBatch?.batchId || ''),
    queryFn: () => (selectedBatch ? listSettlementLines(selectedBatch.batchId) : []),
    enabled: !!selectedBatch,
  })

  // Mutations
  const importMutation = useMutation({
    mutationFn: importSettlementCsv,
    onSuccess: (data) => {
      if (data.alreadyImported) {
        toast.info(t('admin.fin.toast.alreadyImported'), {
          description: t('admin.fin.toast.alreadyImportedDetail', {
            batchId: data.batch.batchId,
            count: data.linesCount,
          }),
        })
      } else {
        toast.success(t('admin.fin.toast.imported'), {
          description: t('admin.fin.toast.importedDetail', { batchId: data.batch.batchId, count: data.linesCount }),
        })
      }
      setIsImportOpen(false)
      setCsvContent('')
      void queryClient.invalidateQueries({ queryKey: SETTLEMENT_BATCHES_KEY })
      void queryClient.invalidateQueries({ queryKey: RECONCILIATION_OVERVIEW_KEY })
    },
    onError: (err: Error) => {
      toast.error(t('admin.fin.toast.importFailed'), { description: err.message || t('admin.fin.toast.invalidCsv') })
    },
  })

  const matchMutation = useMutation({
    mutationFn: matchSettlementBatch,
    onSuccess: (summary) => {
      toast.success(t('admin.fin.toast.reconciled', { batchId: summary.batchId }), {
        description: t('admin.fin.toast.reconciledDetail', {
          matched: summary.matchedLines.toLocaleString(locale),
          discrepancies: summary.discrepancyLines.toLocaleString(locale),
          shortfall: formatVnd(summary.totalDiscrepancyVnd),
        }),
      })
      void queryClient.invalidateQueries({ queryKey: SETTLEMENT_BATCHES_KEY })
      void queryClient.invalidateQueries({ queryKey: DISCREPANCY_CASES_KEY })
      void queryClient.invalidateQueries({ queryKey: JOURNAL_ENTRIES_KEY })
      void queryClient.invalidateQueries({ queryKey: LEDGER_ACCOUNTS_KEY })
      void queryClient.invalidateQueries({ queryKey: RECONCILIATION_OVERVIEW_KEY })
      if (selectedBatch && selectedBatch.batchId === summary.batchId) {
        void queryClient.invalidateQueries({ queryKey: settlementLinesKey(summary.batchId) })
      }
    },
    onError: (err: Error) => {
      toast.error(t('admin.fin.toast.reconcileFailed'), { description: err.message })
    },
  })

  const caseMutation = useMutation({
    mutationFn: ({ caseId, action }: { caseId: string; action: CaseAction }) =>
      runCaseAction(caseId, action),
    onSuccess: (_, { action }) => {
      toast.success(t(CASE_ACTION_MESSAGES[action.type]))
      setResolvingCase(null)
      void queryClient.invalidateQueries({ queryKey: DISCREPANCY_CASES_KEY })
      void queryClient.invalidateQueries({ queryKey: JOURNAL_ENTRIES_KEY })
      void queryClient.invalidateQueries({ queryKey: LEDGER_ACCOUNTS_KEY })
      void queryClient.invalidateQueries({ queryKey: RECONCILIATION_OVERVIEW_KEY })
      if (selectedBatch) {
        void queryClient.invalidateQueries({ queryKey: settlementLinesKey(selectedBatch.batchId) })
      }
    },
    onError: (err: Error) => {
      toast.error(t('admin.fin.toast.resolutionFailed'), { description: err.message })
      void queryClient.invalidateQueries({ queryKey: DISCREPANCY_CASES_KEY })
    },
  })

  const openCount = overview?.openDiscrepancies ?? 0
  const tabs: { id: TabType; label: string }[] = [
    { id: 'discrepancies', label: t('admin.fin.tab.cases') },
    { id: 'batches', label: t('admin.fin.tab.batches', { count: batchTotal }) },
    { id: 'ledger', label: t('admin.fin.tab.ledger', { count: entryTotal }) },
    { id: 'accounts', label: t('admin.fin.tab.accounts', { count: accounts.length }) },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.fin.title')}
        intro={t('admin.fin.intro')}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                void refetchOverview()
                void queryClient.invalidateQueries({ queryKey: DISCREPANCY_CASES_KEY })
                void queryClient.invalidateQueries({ queryKey: SETTLEMENT_BATCHES_KEY })
                void queryClient.invalidateQueries({ queryKey: JOURNAL_ENTRIES_KEY })
                void queryClient.invalidateQueries({ queryKey: LEDGER_ACCOUNTS_KEY })
              }}
              className="btn btn-secondary"
            >
              <RefreshCw className="h-4 w-4" />
              {t('admin.fin.refresh')}
            </button>
            <button type="button" onClick={() => setIsImportOpen(true)} className="btn btn-primary">
              <UploadCloud className="h-4 w-4" />
              {t('admin.fin.importButton')}
            </button>
          </>
        }
      />

      <FinanceOverview overview={overview} batchTotal={batchTotal} entryTotal={entryTotal} />

      <div className="border-b border-rule">
        <nav className="flex gap-6 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-current={activeTab === tab.id ? 'page' : undefined}
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 whitespace-nowrap border-b-2 pb-3 text-sm font-medium ${
                activeTab === tab.id ? 'border-accent text-ink' : 'border-transparent text-ink-2 hover:text-ink'
              }`}
            >
              {tab.label}
              {tab.id === 'discrepancies' && openCount > 0 && (
                <span className="rounded-control ml-2 bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning">
                  {openCount}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'discrepancies' && (
        <FinanceCasesTab
          cases={cases}
          isLoading={isLoadingCases}
          filter={caseFilter}
          onFilterChange={setCaseFilter}
          onResolve={setResolvingCase}
        />
      )}
      {activeTab === 'batches' && (
        <FinanceBatchesTab
          batches={batches}
          isLoading={isLoadingBatches}
          isMatching={matchMutation.isPending}
          page={batchPage}
          pageCount={batchResult?.pageCount ?? 1}
          onPageChange={setBatchPage}
          onShowLines={setSelectedBatch}
          onMatch={(batchId) => matchMutation.mutate(batchId)}
        />
      )}
      {activeTab === 'ledger' && (
        <FinanceJournalTab
          entries={entries}
          isLoading={isLoadingEntries}
          account={ledgerAccountFilter}
          onAccountChange={setLedgerAccountFilter}
          page={entryPage}
          pageCount={entryResult?.pageCount ?? 1}
          onPageChange={setEntryPage}
        />
      )}
      {activeTab === 'accounts' && <FinanceAccountsTab accounts={accounts} isLoading={isLoadingAccounts} />}

      {isImportOpen && (
        <FinanceImportDialog
          source={source}
          s3Key={s3Key}
          content={csvContent}
          isPending={importMutation.isPending}
          onSourceChange={setSource}
          onS3KeyChange={setS3Key}
          onContentChange={setCsvContent}
          onConfirm={() => importMutation.mutate({ source, s3Key, content: csvContent })}
          onClose={() => setIsImportOpen(false)}
        />
      )}
      {selectedBatch && (
        <FinanceLinesDialog
          batch={selectedBatch}
          lines={batchLines}
          isLoading={isLoadingLines}
          onClose={() => setSelectedBatch(null)}
        />
      )}
      {resolvingCase && (
        <FinanceCaseDialog
          key={resolvingCase.caseId}
          discrepancyCase={resolvingCase}
          isPending={caseMutation.isPending}
          onAction={(action) => caseMutation.mutate({ caseId: resolvingCase.caseId, action })}
          onClose={() => setResolvingCase(null)}
        />
      )}
    </div>
  )
}

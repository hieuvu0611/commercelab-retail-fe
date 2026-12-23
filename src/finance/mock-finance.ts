import type { MockRequest, MockResponse } from '@/auth/mock-api'
import type {
  BatchMatchSummary,
  DiscrepancyCauseCategory,
  JournalEntry,
  LedgerAccount,
  ReconciliationCase,
  ReconciliationOverview,
  SettlementBatch,
  SettlementLine,
  SettlementSource,
} from '@/types/finance'

const ok = (data: unknown, message = 'OK', status = 200): MockResponse => ({
  status,
  body: { message, data, status },
})

const failure = (status: number, code: string, message: string): MockResponse => ({
  status,
  body: { message, code, status },
})

export interface MockMovement {
  movementId: string
  kind: 'COLLECTION' | 'REFUND'
  channel: SettlementSource
  orderId: string
  amountVnd: number
  matchedBatchId: string
}

export interface MockFinanceState {
  movements: MockMovement[]
  accounts: Map<string, LedgerAccount>
  entries: JournalEntry[]
  batches: Map<string, SettlementBatch>
  lines: Map<string, SettlementLine[]>
  cases: Map<string, ReconciliationCase>
}

let globalFinanceState: MockFinanceState | null = null

export function getMockFinanceState(): MockFinanceState {
  if (!globalFinanceState) {
    globalFinanceState = createInitialFinanceState()
  }
  return globalFinanceState
}

export function resetMockFinanceState(): void {
  globalFinanceState = createInitialFinanceState()
}

function createInitialFinanceState(): MockFinanceState {
  const accounts = new Map<string, LedgerAccount>([
    [
      '1110',
      {
        accountCode: '1110',
        accountName: 'Cash in Bank (Settlement Account)',
        accountType: 'ASSET',
        balanceVnd: 0,
      },
    ],
    [
      '1120',
      {
        accountCode: '1120',
        accountName: 'Payment Gateway Receivable (VNPay / Stripe)',
        accountType: 'ASSET',
        balanceVnd: 660000,
      },
    ],
    [
      '1310',
      {
        accountCode: '1310',
        accountName: '3PL COD Receivables',
        accountType: 'ASSET',
        balanceVnd: 500000,
      },
    ],
    [
      '1388',
      {
        accountCode: '1388',
        accountName: 'Reconciliation Discrepancies Receivable',
        accountType: 'ASSET',
        balanceVnd: 0,
      },
    ],
    [
      '3388',
      {
        accountCode: '3388',
        accountName: 'Customer Refund Obligations',
        accountType: 'LIABILITY',
        balanceVnd: 0,
      },
    ],
    [
      '5110',
      {
        accountCode: '5110',
        accountName: 'Gross Sales Revenue',
        accountType: 'REVENUE',
        balanceVnd: 660000,
      },
    ],
    [
      '5210',
      {
        accountCode: '5210',
        accountName: 'Sales Returns & Deductions',
        accountType: 'REVENUE',
        balanceVnd: 0,
      },
    ],
    [
      '6410',
      {
        accountCode: '6410',
        accountName: 'Payment Gateway Processing Fees',
        accountType: 'EXPENSE',
        balanceVnd: 0,
      },
    ],
    [
      '6420',
      {
        accountCode: '6420',
        accountName: 'Carrier COD Processing Fees',
        accountType: 'EXPENSE',
        balanceVnd: 15000,
      },
    ],
  ])

  const initialEntry: JournalEntry = {
    entryId: 'je_init_sc11',
    eventType: 'PAYMENT_CAPTURED',
    referenceId: 'O-SC11',
    description: 'Payment captured for order O-SC11',
    postedAt: '2026-11-16T15:30:00Z',
    createdBy: 'PAYMENT_SERVICE',
    postings: [
      { accountCode: '1120', direction: 'DEBIT', amountVnd: 660000 },
      { accountCode: '5110', direction: 'CREDIT', amountVnd: 660000 },
    ],
  }

  const codDeliveryEntry: JournalEntry = {
    entryId: 'je_cod_delivery_01',
    eventType: 'COD_DELIVERY_CONFIRMED',
    referenceId: 'SHP-O-COD-01',
    description: '3PL COD delivery confirmed for parcel SHP-O-COD-01',
    postedAt: '2026-11-17T10:00:00Z',
    createdBy: 'FULFILLMENT_SERVICE',
    postings: [
      { accountCode: '1310', direction: 'DEBIT', amountVnd: 500000 },
      { accountCode: '5110', direction: 'CREDIT', amountVnd: 500000 },
    ],
  }

  const collection = (
    movementId: string,
    channel: SettlementSource,
    orderId: string,
    amountVnd: number
  ): MockMovement => ({
    movementId,
    kind: 'COLLECTION',
    channel,
    orderId,
    amountVnd,
    matchedBatchId: '',
  })

  return {
    movements: [
      collection('mv-sc11', 'GATEWAY', 'O-SC11', 660000),
      collection('mv-100k', 'GATEWAY', 'O-100K', 100000),
      collection('mv-cod-01', 'CARRIER', 'SHP-O-COD-01', 500000),
    ],
    accounts,
    entries: [initialEntry, codDeliveryEntry],
    batches: new Map(),
    lines: new Map(),
    cases: new Map(),
  }
}

const DEBIT_BALANCE_TYPES: LedgerAccount['accountType'][] = ['ASSET', 'EXPENSE']
const COMPENSATING_ACCOUNTS = ['6410', '6420', '1110']

function postEntry(state: MockFinanceState, entry: JournalEntry): void {
  state.entries.push(entry)
  for (const posting of entry.postings) {
    const account = state.accounts.get(posting.accountCode)
    if (!account) continue
    const increases = DEBIT_BALANCE_TYPES.includes(account.accountType) === (posting.direction === 'DEBIT')
    account.balanceVnd += increases ? posting.amountVnd : -posting.amountVnd
  }
}

function lineRefusal(line: SettlementLine, source: SettlementSource): string | null {
  if (line.type !== 'COLLECTION' && line.type !== 'REFUND') {
    return 'the type must be COLLECTION or REFUND'
  }
  if (line.grossAmountVnd <= 0 || line.netAmountVnd <= 0 || line.feeAmountVnd < 0) {
    return 'gross and net amounts must be positive and the fee cannot be negative'
  }
  if (line.type === 'REFUND' && (line.feeAmountVnd !== 0 || source === 'CARRIER')) {
    return 'a refund line cannot carry a fee or appear on a carrier statement'
  }
  return null
}

function statementPostings(
  line: SettlementLine,
  source: SettlementSource,
  movement: MockMovement | undefined
): JournalEntry['postings'] {
  const posting = (accountCode: string, direction: 'DEBIT' | 'CREDIT', amountVnd: number) => ({
    accountCode,
    direction,
    amountVnd,
  })
  const net = line.netAmountVnd
  if (!movement) {
    return line.type === 'REFUND'
      ? [posting('1388', 'DEBIT', net), posting('1110', 'CREDIT', net)]
      : [posting('1110', 'DEBIT', net), posting('3389', 'CREDIT', net)]
  }
  const own = movement.amountVnd
  const fee = movement.kind === 'REFUND' ? 0 : Math.floor(own / 100)
  const shortfall = movement.kind === 'REFUND' ? net - own : own - fee - net
  const gap =
    shortfall === 0
      ? []
      : [posting(shortfall > 0 ? '1388' : '3389', shortfall > 0 ? 'DEBIT' : 'CREDIT', Math.abs(shortfall))]
  if (movement.kind === 'REFUND') {
    return [posting('1120', 'DEBIT', own), ...gap, posting('1110', 'CREDIT', net)]
  }
  return [
    posting('1110', 'DEBIT', net),
    posting(source === 'CARRIER' ? '6420' : '6410', 'DEBIT', fee),
    ...gap,
    posting(source === 'CARRIER' ? '1310' : '1120', 'CREDIT', own),
  ]
}

function matchLine(
  state: MockFinanceState,
  batch: SettlementBatch,
  line: SettlementLine,
  userId: string
): BatchMatchSummary['results'][number] {
  const same = state.movements.filter(
    (m) => m.channel === batch.source && m.orderId === line.orderId && m.kind === line.type
  )
  const open = same.filter((m) => m.matchedBatchId === '')
  const movement = open.find((m) => m.amountVnd === line.grossAmountVnd) ?? open[0]
  const sign = line.type === 'REFUND' ? -1 : 1
  const fee = movement && movement.kind === 'COLLECTION' ? Math.floor(movement.amountVnd / 100) : 0
  const expected = movement ? sign * (movement.amountVnd - fee) : 0
  const actual = sign * line.netAmountVnd
  const difference = expected - actual
  const kind = movement ? 'AMOUNT_MISMATCH' : same.length > 0 ? 'DUPLICATE' : 'EXTRA'
  const status = difference === 0 ? 'MATCHED' : 'DISCREPANCY_OPEN'
  const now = new Date().toISOString()

  if (movement) movement.matchedBatchId = batch.batchId
  line.matchStatus = status
  postEntry(state, {
    entryId: `je_match_${batch.batchId}_${line.lineNumber}`,
    eventType: 'SETTLEMENT_MATCHED',
    referenceId: `${batch.batchId}:${line.orderId}`,
    description: `Statement line for order ${line.orderId} (batch ${batch.batchId})`,
    postedAt: now,
    createdBy: userId,
    postings: statementPostings(line, batch.source, movement),
  })
  if (difference !== 0) {
    const caseId = `case_${batch.batchId}_${line.lineNumber}`
    state.cases.set(caseId, {
      caseId,
      batchId: batch.batchId,
      lineNumber: line.lineNumber,
      orderId: line.orderId,
      transactionRef: line.transactionRef,
      expectedPayoutVnd: expected,
      actualPayoutVnd: actual,
      discrepancyVnd: difference,
      causeCategory: 'UNCLASSIFIED',
      status: 'OPEN',
      assignedTo: '',
      resolvedBy: '',
      resolutionNotes: '',
      createdAt: now,
      updatedAt: now,
      kind,
      movementId: movement?.movementId ?? '',
      proposedBy: '',
      evidenceReference: '',
      compensatingAccount: '',
      writeOff: false,
      rejectionNotes: '',
    })
  }
  return {
    lineNumber: line.lineNumber,
    transactionRef: line.transactionRef,
    orderId: line.orderId,
    grossAmountVnd: line.grossAmountVnd,
    calculatedFeeVnd: fee,
    expectedPayoutVnd: expected,
    actualPayoutVnd: actual,
    discrepancyVnd: difference,
    status,
    message:
      difference === 0
        ? `Line #${line.lineNumber} matched our record`
        : `Line #${line.lineNumber} differs: expected ${expected} VND, partner reported ${actual} VND`,
  }
}

function handleCaseAction(
  state: MockFinanceState,
  caseId: string,
  action: string,
  body: Record<string, unknown>,
  userId: string
): MockResponse {
  const current = state.cases.get(caseId)
  if (!current) {
    return failure(404, 'NOT_FOUND', 'Discrepancy case not found')
  }
  const expectedStatus = action === 'propose' ? 'OPEN' : 'PENDING_APPROVAL'
  if (current.status !== expectedStatus) {
    return failure(409, 'INVALID_CASE_STATE', 'the case is not in a state that allows this action')
  }
  const now = new Date().toISOString()
  const invalid = () =>
    failure(400, 'VALIDATION_FAILED', 'cause, notes, evidence reference and an allowed account are required')
  const save = (changes: Partial<ReconciliationCase>) => {
    const next = { ...current, ...changes, updatedAt: now }
    state.cases.set(caseId, next)
    return next
  }

  if (action === 'propose') {
    const causeCategory = String(body.causeCategory ?? '').trim() as DiscrepancyCauseCategory
    const resolutionNotes = String(body.resolutionNotes ?? '').trim()
    const evidenceReference = String(body.evidenceReference ?? '').trim()
    const compensatingAccount = String(body.compensatingAccountCode || '6410')
    const writeOff = body.writeOff === true
    if (
      !causeCategory ||
      !resolutionNotes ||
      !evidenceReference ||
      !COMPENSATING_ACCOUNTS.includes(compensatingAccount) ||
      writeOff !== (current.kind === 'MISSING')
    ) {
      return invalid()
    }
    return ok(
      save({
        status: 'PENDING_APPROVAL',
        causeCategory,
        resolutionNotes,
        evidenceReference,
        compensatingAccount,
        writeOff,
        rejectionNotes: '',
        proposedBy: userId,
        proposedAt: now,
      }),
      'Resolution submitted for approval'
    )
  }

  if (action === 'reject') {
    const notes = String(body.notes ?? '').trim()
    if (!notes) return invalid()
    return ok(save({ status: 'OPEN', rejectionNotes: notes }), 'Resolution rejected')
  }

  if (userId === current.proposedBy) {
    return failure(403, 'SELF_APPROVAL', 'the proposer cannot approve this resolution')
  }
  const amount = Math.abs(current.discrepancyVnd)
  const [debit, credit] =
    current.discrepancyVnd > 0
      ? [current.compensatingAccount, '1388']
      : ['3389', current.compensatingAccount]
  const journalEntry: JournalEntry = {
    entryId: `je_resolve_${caseId}`,
    eventType: 'DISCREPANCY_RESOLVED',
    referenceId: caseId,
    description: `Discrepancy resolved for case ${caseId} (proposed by ${current.proposedBy}, approved by ${userId}, evidence ${current.evidenceReference})`,
    postedAt: now,
    createdBy: userId,
    postings: [
      { accountCode: debit, direction: 'DEBIT', amountVnd: amount },
      { accountCode: credit, direction: 'CREDIT', amountVnd: amount },
    ],
  }
  postEntry(state, journalEntry)
  const line = state.lines.get(current.batchId)?.find((l) => l.lineNumber === current.lineNumber)
  if (line) line.matchStatus = 'RESOLVED'
  return ok(
    { case: save({ status: 'RESOLVED', resolvedBy: userId, resolvedAt: now }), journalEntry },
    'Discrepancy case resolved'
  )
}

export function handleLedgerMock(
  request: MockRequest,
  userId: string | null,
  state: MockFinanceState = getMockFinanceState()
): MockResponse | null {
  const { method } = request
  // Normalize path removing optional /api/v1 prefix
  let path = request.path
  if (path.startsWith('/api/v1')) {
    path = path.slice(7)
  }

  const body = (typeof request.body === 'object' && request.body !== null
    ? request.body
    : {}) as Record<string, unknown>

  // 1. Overview & Metrics
  if (method === 'GET' && path === '/admin/ledger/reconciliations/summary') {
    let reconciledBatches = 0
    let pendingBatches = 0
    for (const b of state.batches.values()) {
      if (b.status === 'RECONCILED') reconciledBatches++
      else pendingBatches++
    }

    const lines = Array.from(state.lines.values()).flat()
    const totalLinesProcessed = lines.length
    const matchedLines = lines.filter((l) => l.matchStatus === 'MATCHED').length
    const openCases = Array.from(state.cases.values()).filter((c) => c.status !== 'RESOLVED')
    const openDiscrepancies = openCases.length
    const totalDiscrepancyVnd = openCases.reduce((sum, c) => sum + c.discrepancyVnd, 0)

    const overview: ReconciliationOverview = {
      totalBatches: state.batches.size,
      reconciledBatches,
      pendingBatches,
      totalLinesProcessed,
      matchedLines,
      openDiscrepancies,
      totalDiscrepancyVnd,
    }
    return ok(overview, 'Reconciliation overview retrieved')
  }

  // 2. Chart of Accounts
  if (method === 'GET' && path === '/admin/ledger/accounts') {
    return ok(Array.from(state.accounts.values()), 'Accounts retrieved')
  }

  // 3. Journal Entries
  if (method === 'GET' && path === '/admin/ledger/entries') {
    const referenceId = request.query?.referenceId
    let result = state.entries
    if (referenceId) {
      result = result.filter((e) => e.referenceId === referenceId)
    }
    return ok(result, 'Journal entries retrieved')
  }

  // 4. Settlement Batches List
  if (method === 'GET' && path === '/admin/ledger/settlements/batches') {
    const batches = Array.from(state.batches.values()).sort(
      (a, b) => new Date(b.importedAt).getTime() - new Date(a.importedAt).getTime()
    )
    return ok(batches, 'Settlement batches retrieved')
  }

  // 5. Settlement Batch Lines
  const linesMatch = path.match(/^\/admin\/ledger\/settlements\/batches\/([^/]+)\/lines$/)
  if (method === 'GET' && linesMatch) {
    const batchId = decodeURIComponent(linesMatch[1])
    const lines = state.lines.get(batchId) || []
    return ok(lines, 'Settlement lines retrieved')
  }

  // 6. Settlement CSV Import (Idempotent)
  if (method === 'POST' && path === '/admin/ledger/settlements/import') {
    const content = String(body.content || '')
    const s3Key = String(body.s3Key || '')
    const source = String(body.source || 'GATEWAY') as SettlementSource
    if (source !== 'GATEWAY' && source !== 'CARRIER') {
      return failure(400, 'INVALID_CSV', 'the statement source must be GATEWAY or CARRIER')
    }
    if (!content.trim()) {
      return failure(400, 'CONTENT_REQUIRED', 'CSV content or file upload is required')
    }

    // Generate mock hash
    let hashNum = 0
    for (let i = 0; i < content.length; i++) {
      hashNum = (hashNum * 31 + content.charCodeAt(i)) >>> 0
    }
    const fileHash = `hash_${hashNum.toString(16)}`

    // Check idempotency
    for (const b of state.batches.values()) {
      if (b.fileHash === fileHash) {
        return ok(
          { batch: b, alreadyImported: true, linesCount: b.totalRows },
          'Settlement CSV already imported',
          200
        )
      }
    }

    // Parse lines
    const rawLines = content.split('\n').map((l) => l.trim()).filter(Boolean)
    if (rawLines.length < 2) {
      return failure(400, 'INVALID_CSV', 'CSV must have header and at least one row')
    }

    const batchId = `BATCH-${Date.now().toString(36).toUpperCase()}`
    const parsedLines: SettlementLine[] = []
    let totalGross = 0
    let totalFee = 0
    let totalNet = 0

    for (let i = 1; i < rawLines.length; i++) {
      const parts = rawLines[i].split(',').map((p) => p.trim())
      if (parts.length < 7) continue
      const [txRef, orderId, txType, grossStr, feeStr, netStr, transactedAt] = parts
      const gross = parseInt(grossStr, 10) || 0
      const fee = parseInt(feeStr, 10) || 0
      const net = parseInt(netStr, 10) || 0

      const sign = txType === 'REFUND' ? -1 : 1
      totalGross += sign * gross
      totalFee += fee
      totalNet += sign * net

      parsedLines.push({
        lineId: i,
        batchId,
        lineNumber: i,
        transactionRef: txRef,
        orderId,
        type: (txType as SettlementLine['type']) || 'COLLECTION',
        grossAmountVnd: gross,
        feeAmountVnd: fee,
        netAmountVnd: net,
        transactedAt: transactedAt || new Date().toISOString(),
        matchStatus: 'PENDING',
      })
    }

    for (const line of parsedLines) {
      const refusal = lineRefusal(line, source)
      if (refusal) {
        return failure(400, 'INVALID_CSV', `invalid settlement line format at line ${line.lineNumber}: ${refusal}`)
      }
    }

    const batch: SettlementBatch = {
      source,
      batchId,
      filename: s3Key ? s3Key.split('/').pop() || 'settlement.csv' : 'settlement.csv',
      s3Key,
      fileHash,
      totalRows: parsedLines.length,
      totalGrossVnd: totalGross,
      totalFeeVnd: totalFee,
      totalNetVnd: totalNet,
      status: 'IMPORTED',
      importedBy: userId || 'SYSTEM',
      importedAt: new Date().toISOString(),
    }

    state.batches.set(batchId, batch)
    state.lines.set(batchId, parsedLines)

    return ok(
      { batch, alreadyImported: false, linesCount: parsedLines.length },
      'Settlement batch imported successfully',
      201
    )
  }

  // 7. Settlement Batch Match Execution
  const matchMatch = path.match(/^\/admin\/ledger\/settlements\/batches\/([^/]+)\/match$/)
  if (method === 'POST' && matchMatch) {
    const batchId = decodeURIComponent(matchMatch[1])
    const batch = state.batches.get(batchId)
    if (!batch) {
      return failure(404, 'NOT_FOUND', 'Settlement batch not found')
    }

    if (batch.status !== 'IMPORTED') {
      return failure(409, 'ALREADY_MATCHED', 'Settlement batch was already matched')
    }

    const lines = state.lines.get(batchId) || []
    const results = lines.map((line) => matchLine(state, batch, line, userId || 'SYSTEM'))
    const discrepancyLines = results.filter((r) => r.status !== 'MATCHED').length

    batch.status = discrepancyLines > 0 ? 'PARTIALLY_RECONCILED' : 'RECONCILED'

    const summary: BatchMatchSummary = {
      batchId,
      totalLines: lines.length,
      matchedLines: lines.length - discrepancyLines,
      discrepancyLines,
      totalGrossVnd: batch.totalGrossVnd,
      totalFeeVnd: batch.totalFeeVnd,
      totalNetVnd: batch.totalNetVnd,
      totalDiscrepancyVnd: results.reduce((sum, r) => sum + r.discrepancyVnd, 0),
      journalEntriesCreated: lines.length,
      batchStatus: batch.status,
      results,
    }

    return ok(summary, 'Batch reconciliation matched successfully')
  }

  // 8. Discrepancy Cases List
  if (method === 'GET' && path === '/admin/ledger/discrepancies') {
    const status = request.query?.status
    const batchId = request.query?.batchId
    let cases = Array.from(state.cases.values())
    if (status) {
      cases = cases.filter((c) => c.status === status)
    }
    if (batchId) {
      cases = cases.filter((c) => c.batchId === batchId)
    }
    cases.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    return ok(cases, 'Discrepancy cases retrieved')
  }

  // 9. Single Discrepancy Case
  const caseMatch = path.match(/^\/admin\/ledger\/discrepancies\/([^/]+)$/)
  if (method === 'GET' && caseMatch) {
    const caseId = decodeURIComponent(caseMatch[1])
    const c = state.cases.get(caseId)
    if (!c) {
      return failure(404, 'NOT_FOUND', 'Discrepancy case not found')
    }
    return ok(c, 'Discrepancy case retrieved')
  }

  const actionMatch = path.match(/^\/admin\/ledger\/discrepancies\/([^/]+)\/(propose|approve|reject)$/)
  if (method === 'POST' && actionMatch) {
    return handleCaseAction(state, decodeURIComponent(actionMatch[1]), actionMatch[2], body, userId || 'SYSTEM')
  }

  return null
}

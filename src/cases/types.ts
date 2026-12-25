export const CASE_CATEGORIES = [
  'PAYMENT_UNKNOWN_EXPIRED',
  'PICK_SHORTFALL',
  'TRANSFER_DISCREPANCY',
  'SETTLEMENT_MISMATCH',
  'RECEIVING_SHORTAGE',
  'CANCEL_ARBITRATION',
  'PAYMENT_AMOUNT_MISMATCH',
  'DELIVERY_FAILED',
  'PARTIAL_DELIVERY',
  'STOCKTAKE_SHORTAGE',
  'REFUND_STUCK',
] as const

export type CaseCategory = (typeof CASE_CATEGORIES)[number]

export const LEDGER_CASE_PREFIX = 'CASE-LEDGER-'

export interface CaseFollowUp {
  nextAction?: string
  nextActionDueAt?: string
  unknowns?: string
  closureConditions?: string
}

export interface NewExceptionCase extends CaseFollowUp {
  category: CaseCategory
  referenceId: string
  summary: string
}

export type CaseStatus =
  | 'OPEN_UNASSIGNED'
  | 'ASSIGNED_IN_PROGRESS'
  | 'RESOLVED_WITH_EVIDENCE'

export interface TimelineEntry {
  at: string
  actor: string
  action: string
  evidenceUrl?: string
  note?: string
}

export interface ExceptionCase {
  caseId: string
  referenceId: string
  category: CaseCategory
  status: CaseStatus
  ownerId: string | null
  slaFirstAssignDueAt: string
  nextActionDeadline: string
  summary: string
  nextAction: string
  unknowns: string
  closureConditions: string
  resolutionEvidence?: string
  createdAt: string
  updatedAt: string
  timeline: TimelineEntry[]
  isSlaOverdue?: boolean
  isActionOverdue?: boolean
  closureConditionsCode?: CaseCategory
  unknownsCode?: 'DIFFERENCE_UNCLASSIFIED'
}

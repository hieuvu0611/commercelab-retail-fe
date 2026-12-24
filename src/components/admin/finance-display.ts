import { useI18n } from '@/i18n'
import type { DiscrepancyCaseStatus, LineMatchStatus, SettlementBatchStatus } from '@/types/finance'
import { isMessageKey } from './sales-display'
import type { StatusTone } from './status-badge'

export const CASE_STATUS_TONES: Record<DiscrepancyCaseStatus, StatusTone> = {
  OPEN: 'warning',
  PENDING_APPROVAL: 'warning',
  RESOLVED: 'success',
  ESCALATED: 'danger',
  CLOSED: 'neutral',
}

export const BATCH_STATUS_TONES: Record<SettlementBatchStatus, StatusTone> = {
  IMPORTED: 'neutral',
  RECONCILED: 'success',
  PARTIALLY_RECONCILED: 'warning',
}

export const MATCH_STATUS_TONES: Record<LineMatchStatus, StatusTone> = {
  PENDING: 'neutral',
  MATCHED: 'success',
  DISCREPANCY_OPEN: 'warning',
  RESOLVED: 'success',
}

export function useCauseLabel(): (cause: string) => string {
  const { t } = useI18n()
  return (cause) => {
    const key = `admin.fin.cause.${cause}`
    return isMessageKey(key) ? t(key) : cause
  }
}

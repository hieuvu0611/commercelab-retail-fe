import { translate, type I18nContextValue, type MessageKey } from '@/i18n'
import { ApiError } from '@/services/api/api-error'
import {
  RETURN_REASONS,
  RETURN_STATUSES,
  type ReturnCaseReason,
  UNDELIVERED_REASON,
  type ReturnStatus,
} from '@/types/returns'
import { apiErrorMessage } from '@/services/api/error-message'

type Translator = I18nContextValue['t']

const english: Translator = (key, params) => translate('en', key, params)

export const returnStatusLabel = (status: ReturnStatus, t: Translator = english): string =>
  RETURN_STATUSES.includes(status) ? t(`my.returnStatus.${status}`) : status

export const returnReasonLabel = (reason: ReturnCaseReason, t: Translator = english): string =>
  reason === UNDELIVERED_REASON || RETURN_REASONS.some((r) => r.code === reason)
    ? t(`my.returnReason.${reason}`)
    : reason

const PROBLEMS: Record<string, MessageKey> = {
  ORDER_NOT_DELIVERED: 'my.returnProblem.ORDER_NOT_DELIVERED',
  RETURN_WINDOW_CLOSED: 'my.returnProblem.RETURN_WINDOW_CLOSED',
  RETURN_QUANTITY_EXCEEDED: 'my.returnProblem.RETURN_QUANTITY_EXCEEDED',
  SKU_NOT_IN_ORDER: 'my.returnProblem.SKU_NOT_IN_ORDER',
  REFUND_CEILING_EXCEEDED: 'my.returnProblem.REFUND_CEILING_EXCEEDED',
  FORBIDDEN_WAREHOUSE_SCOPE: 'my.returnProblem.FORBIDDEN_WAREHOUSE_SCOPE',
  MAKER_CHECKER_SELF_APPROVAL: 'my.returnProblem.MAKER_CHECKER_SELF_APPROVAL',
  INVALID_STATE: 'my.returnProblem.INVALID_STATE',
}

export function returnProblem(error: unknown, t: Translator = english): string {
  const code = error instanceof ApiError ? error.code : ''
  const key = PROBLEMS[code]
  if (key) return t(key)
  return apiErrorMessage(error, t, 'my.returnProblem.fallback')
}

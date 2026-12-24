import type { FieldError } from 'react-hook-form'
import type { I18nContextValue, MessageKey } from '@/i18n'

export function fieldMessage(
  t: I18nContextValue['t'],
  error: FieldError | undefined,
  keysByIssue: Partial<Record<string, MessageKey>>
): string | undefined {
  const key = keysByIssue[String(error?.type)]
  return key ? t(key) : error?.message
}

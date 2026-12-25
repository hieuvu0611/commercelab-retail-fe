import { en, type I18nContextValue, type MessageKey } from '@/i18n'

const UNNAMED_HTTP_CODE = /^HTTP_(\d{3})$/
const UNEXPLAINED_HTTP_MESSAGE = /^Request failed with status \d{3}$/

const isMessageKey = (key: string): key is MessageKey => Object.prototype.hasOwnProperty.call(en, key)

const codeOf = (error: unknown): string =>
  typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
    ? error.code
    : ''

export function apiErrorMessage(
  error: unknown,
  t: I18nContextValue['t'],
  fallbackKey: MessageKey
): string {
  const code = codeOf(error)
  const serverMessage = error instanceof Error ? error.message : ''
  const status = UNNAMED_HTTP_CODE.exec(code)?.[1]
  if (status && UNEXPLAINED_HTTP_MESSAGE.test(serverMessage)) return t('apiError.HTTP', { status })
  const key = `apiError.${code}`
  if (isMessageKey(key)) return t(key, { detail: serverMessage })
  return serverMessage || t(fallbackKey)
}

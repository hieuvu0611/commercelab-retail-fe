import { DEFAULT_LOCALE, translate, type I18nContextValue } from '@/i18n'
import { ApiError } from '@/services/api/api-error'

const defaultTranslate: I18nContextValue['t'] = (key, params) =>
  translate(DEFAULT_LOCALE, key, params)

/** Plain-words message for a failed catalogue call. Field errors are shown next to their fields instead. */
export function catalogFailureMessage(
  error: unknown,
  t: I18nContextValue['t'] = defaultTranslate
): string {
  if (!(error instanceof ApiError)) return t('admin.catalog.error.generic')
  switch (error.code) {
    case 'CATEGORY_NOT_EMPTY':
      return t('admin.catalog.error.categoryNotEmpty')
    case 'CATEGORY_CYCLE':
      return t('admin.catalog.error.categoryCycle')
    case 'VERSION_CONFLICT':
      return t('admin.catalog.error.versionConflict')
  }
  if (error.status === 403) return t('admin.catalog.error.forbidden')
  if (error.status === 404) return t('admin.catalog.error.notFound')
  if (error.kind === 'network' || error.kind === 'timeout' || error.status === 503)
    return t('admin.catalog.error.unavailable')
  return t('admin.catalog.error.generic')
}

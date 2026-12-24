'use client'

import { useI18n } from '@/i18n'

interface PagerProps {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
}

export function Pager({ page, pageCount, onPageChange }: PagerProps) {
  const { t } = useI18n()
  if (pageCount <= 1) return null
  return (
    <nav aria-label={t('admin.pager.label')} className="mt-4 flex items-center gap-4 text-sm">
      <button type="button" className="btn btn-secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        {t('admin.pager.previous')}
      </button>
      <span>{t('admin.pager.position', { page, pageCount })}</span>
      <button type="button" className="btn btn-secondary" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
        {t('admin.pager.next')}
      </button>
    </nav>
  )
}

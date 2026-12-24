'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { useState } from 'react'
import { listAdminCategories } from '@/catalog/admin-api'
import { getAdminProduct } from '@/catalog/admin-products-api'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n } from '@/i18n'
import { cn } from '@/utils/tw-merge'
import { PageHeader } from './page-header'
import { CategoriesTab, GeneralTab } from './product-general-tabs'
import { ImagesTab } from './product-images-tab'
import {
  productQueryKey,
  STATUS_LABELS,
  STATUS_TONES,
  useProductSaver,
} from './product-editor-shared'
import { StaffOnly } from './staff-only'
import { StatusBadge } from './status-badge'
import { StatusTab } from './product-status-tab'
import { VariantsTab } from './product-variants-tab'

const TABS = [
  { id: 'general', label: 'admin.catalog.editor.tab.general' },
  { id: 'categories', label: 'admin.catalog.editor.tab.categories' },
  { id: 'variants', label: 'admin.catalog.editor.tab.variants' },
  { id: 'images', label: 'admin.catalog.editor.tab.images' },
  { id: 'status', label: 'admin.catalog.editor.tab.status' },
] as const
type TabId = (typeof TABS)[number]['id']

export function ProductEditor({ productId }: { productId: string }) {
  const { t } = useI18n()
  return (
    <StaffOnly role="PRODUCT_STAFF" what={t('admin.catalog.editor.what')}>
      <Editor productId={productId} />
    </StaffOnly>
  )
}

function Editor({ productId }: { productId: string }) {
  const { t } = useI18n()
  const [tab, setTab] = useState<TabId>('general')
  const saver = useProductSaver(productId)
  const product = useQuery({
    queryKey: productQueryKey(productId),
    queryFn: () => getAdminProduct(productId),
  })
  const categories = useQuery({ queryKey: ['admin-categories'], queryFn: listAdminCategories })

  if (product.isError)
    return (
      <div className="mt-6">
        <FormAlert message={t('admin.catalog.editor.loadError')} />
      </div>
    )
  if (!product.data || !categories.data)
    return (
      <p role="status" className="mt-6 text-ink-2">
        {t('admin.catalog.editor.loading')}
      </p>
    )

  const data = product.data
  const isLocked = data.status === 'IN_REVIEW'
  const common = { product: data, saver, isLocked }

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const offset = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!offset) return
    const next = TABS[(index + offset + TABS.length) % TABS.length]
    select(next.id)
    document.getElementById(`tab-${next.id}`)?.focus()
  }
  function select(id: TabId) {
    saver.clear()
    setTab(id)
  }

  return (
    <div>
      <Link href="/admin/catalog/products" className="btn-row mb-3">
        {t('admin.catalog.editor.all')}
      </Link>
      <PageHeader
        title={data.name}
        intro={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={STATUS_TONES[data.status]}>
              {t(STATUS_LABELS[data.status])}
            </StatusBadge>
            <span className="text-muted">
              {t('admin.catalog.editor.version', { version: data.version })}
            </span>
          </span>
        }
      />
      {isLocked && (
        <p className="mt-3 max-w-[40rem] border-l-4 border-ink bg-paper-2 px-4 py-3 text-sm text-ink">
          {t('admin.catalog.editor.locked')}
        </p>
      )}

      <div
        role="tablist"
        aria-label={t('admin.catalog.editor.sections')}
        className="mt-6 flex flex-wrap gap-1 border-b border-rule"
      >
        {TABS.map((entry, index) => (
          <button
            key={entry.id}
            id={`tab-${entry.id}`}
            type="button"
            role="tab"
            aria-selected={tab === entry.id}
            aria-controls={`panel-${entry.id}`}
            tabIndex={tab === entry.id ? 0 : -1}
            onClick={() => select(entry.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              'font-label min-h-11 border-b-2 px-4 text-sm',
              tab === entry.id
                ? 'border-accent text-ink'
                : 'border-transparent text-ink-2 hover:text-ink'
            )}
          >
            {t(entry.label)}
          </button>
        ))}
      </div>

      <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-6">
        {/* key: a saved product has a new version, so each tab restarts from the stored values */}
        {tab === 'general' && <GeneralTab key={data.version} {...common} />}
        {tab === 'categories' && (
          <CategoriesTab key={data.version} {...common} categories={categories.data} />
        )}
        {tab === 'variants' && <VariantsTab key={data.version} {...common} />}
        {tab === 'images' && <ImagesTab {...common} />}
        {tab === 'status' && <StatusTab product={data} saver={saver} />}
      </div>
    </div>
  )
}

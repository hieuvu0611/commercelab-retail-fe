'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  createAdminProduct,
  listAdminProducts,
  reindexSearchCatalog,
} from '@/catalog/admin-products-api'
import { FormAlert } from '@/components/auth/form-alert'
import { TextField } from '@/components/forms/text-field'
import { useI18n } from '@/i18n'
import { formatDate } from '@/utils/format'
import type { ProductStatus } from '@/types/catalog'
import { AdminPanel } from './admin-panel'
import { catalogFailureMessage } from './catalog-errors'
import { PageHeader } from './page-header'
import { STATUS_LABELS, STATUS_TONES } from './product-editor-shared'
import { StaffOnly } from './staff-only'
import { StatusBadge } from './status-badge'

const PAGE_SIZE = 10

export function ProductsAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role="PRODUCT_STAFF" what={t('admin.catalog.products.what')}>
      <ProductTable />
    </StaffOnly>
  )
}

function ProductTable() {
  const { t, locale } = useI18n()
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<ProductStatus | ''>('')
  const [page, setPage] = useState(1)
  const [isCreating, setIsCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [createError, setCreateError] = useState<{ message: string; field?: string }>()
  const [reindexStatus, setReindexStatus] = useState<string>()
  const [reindexing, setReindexing] = useState(false)

  const products = useQuery({
    queryKey: ['admin-products', { q, status, page }],
    queryFn: () => listAdminProducts({ q, ...(status && { status }), page, limit: PAGE_SIZE }),
    placeholderData: (previous) => previous,
  })

  async function create(event: React.FormEvent) {
    event.preventDefault()
    setCreateError(undefined)
    try {
      const product = await createAdminProduct(newName)
      router.push(`/admin/catalog/products/${product.id}`)
    } catch (error) {
      const field = (error as { fieldErrors?: Record<string, string[]> }).fieldErrors?.name?.[0]
      setCreateError({ message: field ?? catalogFailureMessage(error, t), field })
    }
  }

  return (
    <div>
      <PageHeader
        title={t('admin.catalog.products.title')}
        intro={t('admin.catalog.products.intro')}
        actions={
          <>
            <button
              type="button"
              disabled={reindexing}
              className="btn btn-secondary"
              onClick={async () => {
                setReindexing(true)
                setReindexStatus(undefined)
                try {
                  const res = await reindexSearchCatalog()
                  setReindexStatus(
                    t('admin.catalog.products.reindexed', {
                      count: res.indexedCount,
                      index: res.indexName,
                    })
                  )
                } catch (err) {
                  setReindexStatus(catalogFailureMessage(err, t))
                } finally {
                  setReindexing(false)
                }
              }}
            >
              {reindexing
                ? t('admin.catalog.products.reindexing')
                : t('admin.catalog.products.rebuild')}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setIsCreating(true)}>
              {t('admin.catalog.products.new')}
            </button>
          </>
        }
      />
      <div className="mt-6 flex flex-wrap items-end gap-3">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            setQ(search.trim())
            setPage(1)
          }}
          className="flex items-end gap-2"
        >
          <div className="w-56">
            <TextField
              label={t('admin.catalog.products.search')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-secondary">
            {t('admin.catalog.search')}
          </button>
        </form>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-label text-ink">{t('admin.catalog.status')}</span>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as ProductStatus | '')
              setPage(1)
            }}
            className="h-11 border border-rule-2 bg-paper px-3 text-ink"
          >
            <option value="">{t('admin.catalog.products.allStatuses')}</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {t(label)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {reindexStatus && (
        <p role="status" className="mt-4 border-l-4 border-ink bg-paper-2 px-4 py-2 text-sm text-ink">
          {reindexStatus}
        </p>
      )}

      {isCreating && (
        <AdminPanel title={t('admin.catalog.products.new')} onCancel={() => setIsCreating(false)}>
          <form onSubmit={create} noValidate className="mt-4 flex flex-col gap-5">
            {createError && !createError.field && <FormAlert message={createError.message} />}
            <TextField
              label={t('admin.catalog.products.name')}
              autoFocus
              value={newName}
              error={createError?.field}
              onChange={(e) => setNewName(e.target.value)}
            />
            <button type="submit" className="btn btn-primary self-start">
              {t('admin.catalog.products.createDraft')}
            </button>
          </form>
        </AdminPanel>
      )}

      <div className="relative mt-8 overflow-x-auto">
        {products.isError ? (
          <FormAlert message={t('admin.catalog.products.loadError')} />
        ) : !products.data ? (
          <p role="status" className="text-ink-2">
            {t('admin.catalog.products.loading')}
          </p>
        ) : products.data.items.length === 0 ? (
          <p className="text-ink-2">{t('admin.catalog.products.empty')}</p>
        ) : (
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
            <caption className="sr-only">{t('admin.catalog.products.title')}</caption>
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                <th scope="col" className="font-label py-3 pr-4">
                  {t('admin.catalog.products.product')}
                </th>
                <th scope="col" className="font-label py-3 pr-4">
                  {t('admin.catalog.status')}
                </th>
                <th scope="col" className="font-label py-3 pr-4">
                  {t('admin.catalog.products.skus')}
                </th>
                <th scope="col" className="font-label py-3">
                  {t('admin.catalog.products.updated')}
                </th>
              </tr>
            </thead>
            <tbody>
              {products.data.items.map((product) => (
                <tr key={product.id} className="border-b border-rule">
                  <th scope="row" className="py-3 pr-4 font-normal">
                    <Link
                      href={`/admin/catalog/products/${product.id}`}
                      className="font-label text-ink underline"
                    >
                      {product.name}
                    </Link>
                    <span className="block text-muted">{product.brand}</span>
                  </th>
                  <td className="py-3 pr-4">
                    <StatusBadge tone={STATUS_TONES[product.status]}>
                      {t(STATUS_LABELS[product.status])}
                    </StatusBadge>
                  </td>
                  <td className="py-3 pr-4">{product.skuCount ?? '—'}</td>
                  <td className="py-3">
                    {locale === 'vi'
                      ? new Date(product.updatedAt).toLocaleDateString('vi-VN')
                      : formatDate(product.updatedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {products.data && products.data.pageCount > 1 && (
        <nav aria-label={t('admin.pager.label')} className="mt-4 flex items-center gap-4 text-sm">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page <= 1}
            onClick={() => setPage((c) => c - 1)}
          >
            {t('admin.pager.previous')}
          </button>
          <span>
            {t('admin.pager.position', { page, pageCount: products.data.pageCount })}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page >= products.data.pageCount}
            onClick={() => setPage((c) => c + 1)}
          >
            {t('admin.pager.next')}
          </button>
        </nav>
      )}
    </div>
  )
}

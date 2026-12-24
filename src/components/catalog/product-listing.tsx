'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { fetchProductPage } from '@/catalog/catalog-api'
import { listStateToSearch, parseListState, PRODUCTS_PER_PAGE } from '@/catalog/list-query'
import { useI18n, type MessageKey } from '@/i18n'
import { PRODUCT_SORTS, type ProductListParams, type ProductSort } from '@/types/catalog'
import { ProductCard } from './product-card'
import { ProductFilters } from './product-filters'

const FACET_QUERY_LIMIT = 100
const SKELETON_COUNT = 8
const SORT_LABEL_KEYS: Record<ProductSort, MessageKey> = {
  newest: 'shop.listing.sortNewest',
  price_asc: 'shop.listing.sortPriceAsc',
  price_desc: 'shop.listing.sortPriceDesc',
}

interface ProductListingProps {
  /** Category path to list (descendants included). */
  category?: string
  /** Search text; kept in the URL by the search page, not by this component. */
  q?: string
}

function Skeletons() {
  return (
    <ul aria-hidden className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: SKELETON_COUNT }, (_, index) => (
        <li key={index} className="flex animate-pulse flex-col gap-3">
          <div className="aspect-square bg-paper-3" />
          <div className="h-4 w-3/4 bg-paper-3" />
          <div className="h-4 w-1/2 bg-paper-3" />
        </li>
      ))}
    </ul>
  )
}

export function ProductListing({ category, q }: ProductListingProps) {
  const { t } = useI18n()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  const state = parseListState(searchParams)
  const scope: ProductListParams = { ...(category && { category }), ...(q && { q }) }

  const products = useQuery({
    queryKey: ['products', scope, state],
    queryFn: () => fetchProductPage({ ...scope, ...state, limit: PRODUCTS_PER_PAGE }),
    placeholderData: (previous) => previous,
  })

  // Facet options come from the result set without attribute filters or paging, so ticking one colour
  // does not hide the others.
  const facetSource = useQuery({
    queryKey: ['product-facets', scope, state.minPrice, state.maxPrice],
    queryFn: () =>
      fetchProductPage({
        ...scope,
        ...(state.minPrice && { minPrice: state.minPrice }),
        ...(state.maxPrice && { maxPrice: state.maxPrice }),
        limit: FACET_QUERY_LIMIT,
      }),
    placeholderData: (previous) => previous,
  })
  const facets: Record<string, string[]> = {}
  for (const item of facetSource.data?.items ?? []) {
    for (const [axis, values] of Object.entries(item.attributes)) {
      facets[axis] = [...new Set([...(facets[axis] ?? []), ...values])].sort()
    }
  }
  for (const [axis, values] of Object.entries(state.attrs ?? {})) {
    facets[axis] = [...new Set([...(facets[axis] ?? []), ...values])].sort()
  }

  const hrefFor = (next: ProductListParams) => {
    const search = listStateToSearch(next, q).toString()
    return search ? `${pathname}?${search}` : pathname
  }
  // The search page keeps q in its own URL; categories do not have one.
  const apply = (next: ProductListParams) => router.replace(hrefFor(next), { scroll: false })
  const clear = () => router.replace(hrefFor({}), { scroll: false })
  const hasFilters = Boolean(
    state.minPrice || state.maxPrice || Object.values(state.attrs ?? {}).some((v) => v.length)
  )

  return (
    <div className="mt-8 grid gap-8 md:grid-cols-[14rem_minmax(0,1fr)]">
      <aside aria-label={t('shop.listing.filters')}>
        <button
          type="button"
          aria-expanded={showFilters}
          aria-controls="product-filters"
          onClick={() => setShowFilters((open) => !open)}
          className="btn btn-secondary w-full md:hidden"
        >
          {t(showFilters ? 'shop.listing.hideFilters' : 'shop.listing.showFilters')}
        </button>
        <div id="product-filters" className={`${showFilters ? 'mt-4 block' : 'hidden'} md:block`}>
          <ProductFilters state={state} facets={facets} onChange={apply} onClear={clear} />
        </div>
      </aside>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p role="status" className="text-sm text-ink-2">
            {products.data
              ? t(products.data.total === 1 ? 'shop.listing.countOne' : 'shop.listing.countMany', {
                  count: products.data.total,
                })
              : t('shop.loading')}
            {products.data?.searchEngine === 'opensearch' && (
              <span className="ml-2 rounded bg-paper-2 px-2 py-0.5 text-xs text-ink">
                {t('shop.listing.liveSearch')}
              </span>
            )}
          </p>
          <label className="flex items-center gap-2 text-sm text-ink">
            <span className="font-label">{t('shop.listing.sortBy')}</span>
            <select
              value={state.sort}
              onChange={(event) =>
                apply({ ...state, sort: event.target.value as ProductSort, page: 1 })
              }
              className="h-11 border border-rule-2 bg-paper px-3 text-ink focus-visible:border-ink"
            >
              {PRODUCT_SORTS.map((sort) => (
                <option key={sort} value={sort}>
                  {t(SORT_LABEL_KEYS[sort])}
                </option>
              ))}
            </select>
          </label>
        </div>

        {products.data?.facets?.brands && products.data.facets.brands.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-2">
            <span className="font-label text-ink">{t('shop.listing.topBrands')}</span>
            {products.data.facets.brands.map((b) => (
              <Link
                key={b.key}
                href={`${pathname}?q=${encodeURIComponent(b.key)}`}
                className="rounded border border-rule-2 bg-paper-2 px-2 py-0.5 hover:bg-paper-3"
              >
                {b.key} ({b.count})
              </Link>
            ))}
          </div>
        )}

        <div className="mt-6">
          {products.isError ? (
            <div role="alert" className="border-l-4 border-error bg-paper-2 px-4 py-3">
              <p className="text-ink">{t('shop.listing.loadFailed')}</p>
              <button
                type="button"
                onClick={() => void products.refetch()}
                className="font-label mt-2 min-h-11 text-ink underline"
              >
                {t('shop.tryAgain')}
              </button>
            </div>
          ) : !products.data ? (
            <Skeletons />
          ) : products.data.items.length === 0 ? (
            <div className="border-t border-rule-2 bg-paper-2 px-6 py-8">
              <p className="font-label text-lg text-ink">
                {q
                  ? t('shop.listing.noneForQuery', { query: q })
                  : t('shop.listing.noneForFilters')}
              </p>
              <p className="mt-2 text-ink-2">
                {t(hasFilters ? 'shop.listing.removeFilter' : 'shop.listing.tryDifferent')}
              </p>
              {hasFilters && (
                <button type="button" onClick={clear} className="btn btn-secondary mt-4">
                  {t('shop.filters.clear')}
                </button>
              )}
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
              {products.data.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </ul>
          )}
        </div>

        {products.data && products.data.pageCount > 1 && (
          <nav aria-label={t('shop.listing.pages')} className="mt-10 flex items-center gap-4 text-sm">
            {(state.page ?? 1) > 1 && (
              <Link
                href={hrefFor({ ...state, page: (state.page ?? 1) - 1 })}
                className="btn btn-secondary"
              >
                {t('shop.listing.previous')}
              </Link>
            )}
            <span>
              {t('shop.listing.pageOf', {
                page: state.page ?? 1,
                count: products.data.pageCount,
              })}
            </span>
            {(state.page ?? 1) < products.data.pageCount && (
              <Link
                href={hrefFor({ ...state, page: (state.page ?? 1) + 1 })}
                className="btn btn-secondary"
              >
                {t('shop.listing.next')}
              </Link>
            )}
          </nav>
        )}
      </div>
    </div>
  )
}

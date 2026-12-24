'use client'

import Link from 'next/link'
import { categoryHref } from '@/catalog/category-tree'
import { useI18n } from '@/i18n'
import type { CategoryNode } from '@/types/catalog'

export function SubcategoryList({ categories }: { categories: CategoryNode[] }) {
  const { t } = useI18n()
  return (
    <ul aria-label={t('shop.category.subcategories')} className="mt-6 flex flex-wrap gap-3">
      {categories.map((category) => (
        <li key={category.id}>
          <Link href={categoryHref(category.path)} className="btn btn-secondary">
            {category.name}
          </Link>
        </li>
      ))}
    </ul>
  )
}

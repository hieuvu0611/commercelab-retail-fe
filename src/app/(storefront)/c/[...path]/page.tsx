import type { Metadata } from 'next'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { categoryBreadcrumb, categoryChain } from '@/catalog/category-tree'
import { fetchCategoryTreeOrNull } from '@/catalog/server-api'
import { CatalogBreadcrumb } from '@/components/catalog/catalog-breadcrumb'
import { ProductListing } from '@/components/catalog/product-listing'
import { SubcategoryList } from '@/components/catalog/subcategory-list'

interface PageProps {
  params: Promise<{ path: string[] }>
}

async function loadChain(path: string[]) {
  const tree = await fetchCategoryTreeOrNull()
  return tree ? categoryChain(tree, path.join('/')) : undefined
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const chain = await loadChain((await params).path)
  return { title: chain ? `${chain[chain.length - 1].name} — CommerceLab Retail` : 'Category' }
}

export default async function CategoryPage({ params }: PageProps) {
  const chain = await loadChain((await params).path)
  if (!chain) notFound()
  const category = chain[chain.length - 1]

  return (
    <section>
      <CatalogBreadcrumb entries={categoryBreadcrumb(chain)} />
      <h1 className="mt-4 text-display">{category.name}</h1>
      {category.children.length > 0 && <SubcategoryList categories={category.children} />}
      <Suspense>
        <ProductListing category={category.path} />
      </Suspense>
    </section>
  )
}

import type { MetadataRoute } from 'next'
import { fetchCategoryTree, serverGet } from '@/catalog/server-api'
import { LEGAL_ROUTES, STOREFRONT_ROUTES } from '@/configs/navigation'
import type { CategoryNode, ProductListItem } from '@/types/catalog'
import { siteUrl } from '@/utils/site-url'

export const dynamic = 'force-dynamic'

const PRODUCTS_PER_REQUEST = 100

function categoryPaths(nodes: CategoryNode[]): string[] {
  return nodes.flatMap((node) => [`/c/${node.path}`, ...categoryPaths(node.children)])
}

async function productPaths(page = 1): Promise<string[]> {
  const items = await serverGet<ProductListItem[]>('/products', {
    page: String(page),
    limit: String(PRODUCTS_PER_REQUEST),
  })
  const paths = items.map((item) => `/p/${item.slug}`)
  if (items.length < PRODUCTS_PER_REQUEST) return paths
  return [...paths, ...(await productPaths(page + 1))]
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const [tree, products] = await Promise.all([fetchCategoryTree(), productPaths()])
  const paths = [
    STOREFRONT_ROUTES.home,
    ...LEGAL_ROUTES.map((link) => link.href),
    ...categoryPaths(tree),
    ...products,
  ]
  return paths.map((path) => ({ url: `${base}${path}` }))
}

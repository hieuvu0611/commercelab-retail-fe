import Link from 'next/link'
import { categoryHref } from '@/catalog/category-tree'
import { TranslatedText } from '@/i18n/translated-text'
import type { CategoryNode, ProductListItem } from '@/types/catalog'
import { ProductCard } from './product-card'

export function Hero({ shopHref }: { shopHref: string }) {
  return (
    <section className="rounded-card bg-paper-2 flex flex-col gap-4 px-5 py-6 md:flex-row md:items-end md:justify-between md:px-8">
      <div className="min-w-0">
      <h1 className="text-display max-w-[18ch]">
        <TranslatedText id="home.heroTitle" />
      </h1>
      <p className="mt-2 max-w-[60ch] text-ink-2">
        <TranslatedText id="home.heroSubtitle" />
      </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-3">
        <Link href={shopHref} className="btn btn-primary">
          <TranslatedText id="home.shopNow" />
        </Link>
        <Link href="/search?q=bottle" className="btn btn-secondary">
          <TranslatedText id="home.findBottle" />
        </Link>
      </div>
    </section>
  )
}

export function FeaturedCategories({ categories }: { categories: CategoryNode[] }) {
  if (categories.length === 0) return null
  return (
    <section aria-labelledby="featured-categories" className="mt-10">
      <h2 id="featured-categories" className="text-2xl">
        <TranslatedText id="home.shopByCategory" />
      </h2>
      <ul className="mt-4 grid gap-3 md:grid-cols-3">
        {categories.map((category) => (
          <li key={category.id}>
            <Link href={categoryHref(category.path)} className="group rounded-card border-rule hover:border-accent block h-full border px-5 py-4 no-underline transition-colors duration-150">
              <span className="font-label text-xl text-ink group-hover:underline">
                {category.name}
              </span>
              {category.children.length > 0 && (
                <span className="mt-1 block text-sm text-muted">
                  {category.children.map((child) => child.name).join(' · ')}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function NewProductsRail({ products }: { products: ProductListItem[] }) {
  if (products.length === 0) return null
  return (
    <section aria-labelledby="new-products" className="mt-8">
      <h2 id="new-products" className="text-2xl">
        <TranslatedText id="home.newArrivals" />
      </h2>
      <ul className="relative mt-4 flex snap-x gap-4 overflow-x-auto pb-4 md:grid md:grid-cols-4 md:gap-x-5 md:gap-y-8 md:overflow-visible">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            className="w-44 shrink-0 snap-start md:w-auto"
          />
        ))}
      </ul>
    </section>
  )
}

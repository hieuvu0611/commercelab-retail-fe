import Link from 'next/link'
import { Fragment } from 'react'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { TranslatedText } from '@/i18n'
import type { BreadcrumbEntry } from '@/types/catalog'

export function CatalogBreadcrumb({ entries }: { entries: BreadcrumbEntry[] }) {
  const labelOf = (entry: BreadcrumbEntry) =>
    entry.href === '/' ? <TranslatedText id="shop.breadcrumb.home" /> : entry.label

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {entries.map((entry, index) => (
          <Fragment key={`${entry.label}-${index}`}>
            {index > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {entry.href ? (
                <Link href={entry.href} className="text-ink-2 underline">
                  {labelOf(entry)}
                </Link>
              ) : (
                <BreadcrumbPage>{labelOf(entry)}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { holdsAny, INVENTORY_PAGES } from '@/configs/admin-access'
import { useI18n, type MessageKey } from '@/i18n'

interface NavTab {
  labelKey: MessageKey
  href: string
}

const TABS: NavTab[] = [
  { labelKey: 'admin.inv.tab.balances', href: '/admin/inventory' },
  { labelKey: 'admin.inv.tab.transfers', href: '/admin/inventory/transfers' },
  { labelKey: 'admin.inv.tab.receiving', href: '/admin/inventory/receiving' },
  { labelKey: 'admin.inv.tab.returns', href: '/admin/inventory/supplier-returns' },
  { labelKey: 'admin.inv.tab.stocktakes', href: '/admin/inventory/stocktakes' },
  { labelKey: 'admin.inv.tab.adjustments', href: '/admin/inventory/adjustments' },
]

export function InventoryNav() {
  const { t } = useI18n()
  const pathname = usePathname()
  const roles = useSession().data?.user?.roles ?? []
  const tabs = TABS.filter((tab) =>
    INVENTORY_PAGES.some((page) => page.href === tab.href && holdsAny(roles, page.roles))
  )

  return (
    <div className="border-b border-rule pb-1 mb-6">
      <nav className="flex gap-2 overflow-x-auto p-1 md:flex-wrap md:overflow-visible" aria-label={t('admin.inv.sectionsLabel')}>
        {tabs.map((tab) => {
          const isActive = pathname === tab.href
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`rounded-control font-label flex min-h-10 shrink-0 items-center whitespace-nowrap px-3.5 text-sm no-underline transition-colors duration-150 ${
                isActive
                  ? 'bg-accent text-accent-ink'
                  : 'bg-paper-2 text-ink-2 hover:bg-paper-3 hover:text-ink'
              }`}
            >
              {t(tab.labelKey)}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}

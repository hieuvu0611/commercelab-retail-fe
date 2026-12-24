'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { holdsAny, INVENTORY_PAGES } from '@/configs/admin-access'

interface NavTab {
  label: string
  href: string
}

const TABS: NavTab[] = [
  { label: 'Stock Balances', href: '/admin/inventory' },
  { label: 'Inter-Warehouse Transfers', href: '/admin/inventory/transfers' },
  { label: 'Inbound QC & Receiving', href: '/admin/inventory/receiving' },
  { label: 'Supplier Returns', href: '/admin/inventory/supplier-returns' },
  { label: 'Stocktakes', href: '/admin/inventory/stocktakes' },
  { label: 'Stock Adjustments', href: '/admin/inventory/adjustments' },
]

export function InventoryNav() {
  const pathname = usePathname()
  const roles = useSession().data?.user?.roles ?? []
  const tabs = TABS.filter((tab) =>
    INVENTORY_PAGES.some((page) => page.href === tab.href && holdsAny(roles, page.roles))
  )

  return (
    <div className="border-b border-rule pb-2 mb-6">
      <nav className="flex flex-wrap gap-2" aria-label="Inventory Sections">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`rounded-control font-label flex min-h-10 items-center px-3.5 text-sm no-underline transition-colors duration-150 ${
                isActive
                  ? 'bg-accent text-accent-ink'
                  : 'bg-paper-2 text-ink-2 hover:bg-paper-3 hover:text-ink'
              }`}
            >
              {tab.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}

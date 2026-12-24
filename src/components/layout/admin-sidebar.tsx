'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/utils/tw-merge'
import { ADMIN_NAV, isCurrentPath } from '@/configs/navigation'
import { useI18n } from '@/i18n'
import { useSession } from 'next-auth/react'
import { reachableHref } from '@/configs/admin-access'

interface AdminSidebarProps {
  id?: string
  onNavigate?: () => void
}

export function AdminSidebar({ id, onNavigate }: AdminSidebarProps) {
  const pathname = usePathname()
  const { t } = useI18n()
  const roles = useSession().data?.user?.roles ?? []
  const groups = ADMIN_NAV.map((group) => ({
    ...group,
    links: group.links.flatMap((link) => {
      const href = reachableHref(link.href, roles)
      return href ? [{ ...link, section: link.href, href }] : []
    }),
  })).filter((group) => group.links.length > 0)

  return (
    <nav id={id} aria-label={t('admin.shell.backoffice')} className="flex flex-col gap-5 px-3 py-5 shell:sticky shell:top-14 shell:max-h-[calc(100dvh-3.5rem)] shell:overflow-y-auto">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="font-label px-3 pb-1 text-xs text-muted">
            {group.labelKey ? t(group.labelKey) : group.label}
          </p>
          <ul>
            {group.links.map((link) => {
              const isCurrent = isCurrentPath(pathname, link.section)
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={onNavigate}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={cn(
                      'font-label rounded-control flex h-10 items-center px-3 text-sm no-underline transition-colors duration-150',
                      isCurrent
                        ? 'bg-accent text-accent-ink'
                        : 'text-ink-2 hover:bg-paper-3 hover:text-ink'
                    )}
                  >
                    {link.labelKey ? t(link.labelKey) : link.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

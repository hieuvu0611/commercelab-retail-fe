'use client'

import { useSession } from 'next-auth/react'
import type { ReactNode } from 'react'
import { useI18n } from '@/i18n'
import { useRoleLabel } from './use-role-label'

/** Renders children only for users holding `role` (or any of several roles); everyone else sees a plain explanation. */
export function StaffOnly({
  role,
  what,
  children,
}: {
  role: string | readonly string[]
  /** What the role allows, for the message: "manage categories". */
  what: string
  children: ReactNode
}) {
  const { data: session, status } = useSession()
  const { t, locale } = useI18n()
  const roleLabel = useRoleLabel()
  if (status === 'loading') {
    return (
      <p role="status" className="mt-6 text-ink-2">
        {t('admin.common.loading')}
      </p>
    )
  }
  const roles = typeof role === 'string' ? [role] : role
  if (!session?.user?.roles.some((held) => roles.includes(held))) {
    const names = new Intl.ListFormat(locale, { type: 'disjunction' }).format(
      roles.map((name) => roleLabel(name).toLowerCase())
    )
    return (
      <div className="rounded-card mt-6 max-w-[40rem] border border-rule bg-paper-2 px-6 py-8">
        <p className="font-label text-lg text-ink">{t('admin.staffOnly.title', { what })}</p>
        <p className="mt-2 max-w-[52ch] text-ink-2">
          {t(roles.length > 1 ? 'admin.staffOnly.many' : 'admin.staffOnly.one', { roles: names })}
        </p>
      </div>
    )
  }
  return <>{children}</>
}

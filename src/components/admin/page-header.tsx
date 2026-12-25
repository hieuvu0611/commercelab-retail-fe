import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: ReactNode
  intro?: ReactNode
  actions?: ReactNode
}

export function PageHeader({ title, intro, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-[min(100%,18rem)] flex-1">
        <h1 className="text-3xl">{title}</h1>
        {intro && <p className="mt-1 max-w-[70ch] text-sm text-ink-2">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

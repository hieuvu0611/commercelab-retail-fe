import type { Metadata } from 'next'
import { LiveMonitor } from '@/components/admin/live-monitor'
import { ReliabilityMonitor } from '@/components/admin/reliability-monitor'
import { StaffOnly } from '@/components/admin/staff-only'
import { RELIABILITY_ROLES } from '@/configs/admin-access'
import { TranslatedText } from '@/i18n'

export const metadata: Metadata = {
  title: 'Reliability — CommerceLab Retail',
}

export default function AdminReliabilityPage() {
  return (
    <section className="max-w-[96rem]">
      <h1 className="text-3xl">
        <TranslatedText id="reliability.title" />
      </h1>
      <p className="mt-2 max-w-[60ch] text-ink-2">
        <TranslatedText id="reliability.intro" />
      </p>
      <StaffOnly role={RELIABILITY_ROLES} what="view reliability results">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 xl:items-start">
          <LiveMonitor />
          <ReliabilityMonitor />
        </div>
      </StaffOnly>
    </section>
  )
}

import type { Metadata } from 'next'
import { LiveMonitor } from '@/components/admin/live-monitor'
import { ReliabilityMonitor } from '@/components/admin/reliability-monitor'
import { StaffOnly } from '@/components/admin/staff-only'
import { TranslatedText } from '@/i18n'

export const metadata: Metadata = {
  title: 'Reliability — CommerceLab Retail',
}

export default function AdminReliabilityPage() {
  return (
    <section className="max-w-[72rem]">
      <h1 className="text-3xl">
        <TranslatedText id="reliability.title" />
      </h1>
      <p className="mt-2 max-w-[60ch] text-ink-2">
        <TranslatedText id="reliability.intro" />
      </p>
      <StaffOnly role={['OPS_MGR', 'ACCESS_ADMIN']} what="view reliability results">
        <LiveMonitor />
        <ReliabilityMonitor />
      </StaffOnly>
    </section>
  )
}

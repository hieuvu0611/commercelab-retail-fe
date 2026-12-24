import { AnalyticsDashboard } from '@/components/admin/analytics-dashboard'

export const metadata = {
  title: 'OLAP Analytics (ClickHouse) — CommerceLab Admin',
}

export default function AdminAnalyticsPage() {
  return (
    <section className="max-w-[68rem]">
      <AnalyticsDashboard />
    </section>
  )
}

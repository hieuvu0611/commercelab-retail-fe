import { CampaignsAdmin } from '@/components/admin/campaigns-admin'

export const metadata = {
  title: 'Promotion Campaigns — CommerceLab Admin',
}

export default function AdminCampaignsPage() {
  return (
    <section className="max-w-[68rem]">
      <CampaignsAdmin />
    </section>
  )
}

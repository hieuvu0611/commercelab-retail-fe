import type { Metadata } from 'next'
import { ShipmentAdminDetail } from '@/components/admin/shipment-detail'

export const metadata: Metadata = {
  title: 'Shipment — CommerceLab Retail',
}

export default async function AdminShipmentPage({
  params,
}: Readonly<{ params: Promise<{ shipmentId: string }> }>) {
  const { shipmentId } = await params
  return (
    <section className="max-w-[64rem]">
      <ShipmentAdminDetail shipmentId={shipmentId} />
    </section>
  )
}

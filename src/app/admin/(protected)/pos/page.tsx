import type { Metadata } from 'next'
import { PosTerminalAdmin } from '@/components/admin/pos-terminal-admin'

export const metadata: Metadata = {
  title: 'Counter POS — CommerceLab Retail',
}

export default function AdminPosPage() {
  return (
    <section className="max-w-[68rem]">
      <PosTerminalAdmin />
    </section>
  )
}

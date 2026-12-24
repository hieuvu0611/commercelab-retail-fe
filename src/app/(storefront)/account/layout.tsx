import type { Metadata } from 'next'
import { AccountNav } from '@/components/account/account-nav'
import { TranslatedText } from '@/i18n'

export const metadata: Metadata = {
  title: 'Your account — CommerceLab Retail',
}

export default function AccountLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <section className="border-t border-rule pt-6">
      <h1 className="text-3xl">
        <TranslatedText id="my.area.title" />
      </h1>
      <AccountNav />
      {children}
    </section>
  )
}

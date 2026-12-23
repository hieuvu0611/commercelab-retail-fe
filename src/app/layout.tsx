import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { Bricolage_Grotesque, Source_Serif_4 } from 'next/font/google'
import './globals.css'
import { DEFAULT_LOCALE, LOCALE_COOKIE_NAME, isLocale } from '@/i18n/types'
import { Providers } from './providers'

const bricolage = Bricolage_Grotesque({
  variable: '--font-bricolage',
  subsets: ['latin', 'vietnamese'],
  axes: ['opsz', 'wdth'],
  display: 'swap',
})

const sourceSerif = Source_Serif_4({
  variable: '--font-source-serif',
  subsets: ['latin', 'vietnamese'],
  axes: ['opsz'],
  style: ['normal', 'italic'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'CommerceLab Retail — Personal & Travel Accessories',
  description:
    'First-party retail of backpacks, insulated bottles and outdoor gear, with warehouse, order and payment operations.',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const saved = (await cookies()).get(LOCALE_COOKIE_NAME)?.value
  const locale = isLocale(saved) ? saved : undefined

  return (
    <html
      lang={locale ?? DEFAULT_LOCALE}
      className={`${bricolage.variable} ${sourceSerif.variable}`}
    >
      <body>
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  )
}

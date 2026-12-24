import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { Be_Vietnam_Pro } from 'next/font/google'
import './globals.css'
import { DEFAULT_LOCALE, LOCALE_COOKIE_NAME, isLocale } from '@/i18n/types'
import { Providers } from './providers'

const sans = Be_Vietnam_Pro({
  variable: '--font-sans-vn',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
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
      className={sans.variable}
    >
      <body>
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  )
}

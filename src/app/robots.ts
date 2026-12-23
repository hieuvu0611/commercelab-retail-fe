import type { MetadataRoute } from 'next'
import { siteUrl } from '@/utils/site-url'

export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      disallow: ['/account', '/checkout', '/admin', '/reset-password', '/api'],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  }
}

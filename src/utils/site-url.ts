export function siteUrl(): string {
  const url = process.env.NEXTAUTH_URL
  if (!url) throw new Error('NEXTAUTH_URL is not configured')
  return url.replace(/\/+$/, '')
}

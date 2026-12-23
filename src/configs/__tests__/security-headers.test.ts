import nextConfig from '../../../next.config'

describe('security headers', () => {
  it('sends the framing, sniffing, referrer and permission headers on every page', async () => {
    const rules = (await nextConfig.headers?.()) ?? []

    expect(rules).toHaveLength(1)
    expect(rules[0].source).toBe('/(.*)')
    expect(
      Object.fromEntries(rules[0].headers.map((header) => [header.key, header.value]))
    ).toEqual({
      'Content-Security-Policy':
        "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    })
  })
})

export function clientAddress(
  forwardedFor: string | null | undefined,
  trustedHops: number
): string | undefined {
  if (trustedHops < 1) return undefined
  const entries = (forwardedFor ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
  return entries[entries.length - trustedHops]
}

export function forwardedClientAddress(
  forwardedFor: string | null | undefined
): string | undefined {
  const hops = Number(process.env.TRUSTED_PROXY_HOPS ?? 0)
  return clientAddress(forwardedFor, Number.isInteger(hops) ? hops : 0)
}

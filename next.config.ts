import type { NextConfig } from 'next'
import { assertNoMockInProduction } from './src/auth/mock-build-guard'
import { SECURITY_HEADERS } from './src/configs/security-headers'

assertNoMockInProduction(process.env)

const nextConfig: NextConfig = {
  output: process.env.NEXT_OUTPUT_STANDALONE === 'true' ? 'standalone' : undefined,
  async headers() {
    return [{ source: '/(.*)', headers: SECURITY_HEADERS }]
  },
}

export default nextConfig

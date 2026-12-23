import type { NextConfig } from 'next'
import { assertNoMockInProduction } from './src/auth/mock-build-guard'

assertNoMockInProduction(process.env)

const nextConfig: NextConfig = {
  /* config options here */
}

export default nextConfig

export function assertNoMockInProduction(env: Partial<Record<string, string>>): void {
  const isMockProduction = env.NODE_ENV === 'production' && env.NEXT_PUBLIC_MOCK_MODE === 'true'
  if (isMockProduction && env.ALLOW_MOCK_IN_PRODUCTION !== 'true') {
    throw new Error('NEXT_PUBLIC_MOCK_MODE=true in a production build needs ALLOW_MOCK_IN_PRODUCTION=true')
  }
}

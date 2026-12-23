import { backofficeApi } from '@/services/api/clients'
import { getLive, liveKey, reliabilityKey } from '../reliability-api'

jest.mock('@/services/api/clients', () => ({ backofficeApi: { get: jest.fn(), post: jest.fn() } }))

it('reads the live snapshot with a short timeout and no sign-out on 401', async () => {
  const snapshot = { generatedAt: '2026-12-23T10:00:00Z' }
  jest.mocked(backofficeApi.get).mockResolvedValue({ data: snapshot })

  await expect(getLive()).resolves.toBe(snapshot)
  expect(backofficeApi.get).toHaveBeenCalledWith('/backoffice/reliability/live', {
    skipUnauthorizedHandler: true,
    timeout: 4000,
  })
})

it('keeps the live key outside the scenario key so starting a run does not reset it', () => {
  expect(liveKey[0]).not.toBe(reliabilityKey[0])
})

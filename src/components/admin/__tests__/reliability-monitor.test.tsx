import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { ReliabilityMonitor } from '../reliability-monitor'

const mockGet = jest.fn()
jest.mock('@/reliability/reliability-api', () => ({
  reliabilityKey: ['reliability'],
  getReliability: () => mockGet(),
}))

function renderMonitor() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ReliabilityMonitor />
    </QueryClientProvider>
  )
}

it('shows measured checks and marks scenarios without a run as not run', async () => {
  mockGet.mockResolvedValue([
    {
      id: 'zero-downtime-deploy',
      category: 'DEPLOYMENT',
      critical: true,
      runs: [
        {
          runId: 'r1',
          status: 'FAILED',
          progress: 100,
          target: 'http://lab',
          startedAt: '2026-12-23T10:00:00Z',
          checks: [{ name: 'zeroFailedRequests', expected: '0 failed', actual: '7', passed: false }],
        },
      ],
    },
    { id: 'spike', category: 'LOAD', critical: true, runs: [] },
  ])
  renderMonitor()

  expect(await screen.findByRole('heading', { name: 'Zero-downtime deploy' })).toBeInTheDocument()
  expect(screen.getByText('zeroFailedRequests')).toBeInTheDocument()
  expect(screen.getAllByText('Failed').length).toBeGreaterThan(0)
  expect(screen.getByText('Not run')).toBeInTheDocument()
})

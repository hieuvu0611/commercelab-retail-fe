import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ReliabilityMonitor } from '../reliability-monitor'

const mockGet = jest.fn()
const mockRunner = jest.fn()
const mockStart = jest.fn()
jest.mock('@/reliability/reliability-api', () => ({
  reliabilityKey: ['reliability'],
  runnerKey: ['reliability', 'runner'],
  getReliability: () => mockGet(),
  getRunner: () => mockRunner(),
  startRun: (scenarioId: string) => mockStart(scenarioId),
}))

function renderMonitor() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ReliabilityMonitor />
    </QueryClientProvider>
  )
}

beforeEach(() => mockRunner.mockResolvedValue({ enabled: true, online: false, capabilities: [] }))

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
          checks: [
            { name: 'zeroFailedRequests', expected: '0 failed', actual: '7', passed: false },
          ],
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

it('starts a run only for scenarios the connected runner supports', async () => {
  mockRunner.mockResolvedValue({ enabled: true, online: true, capabilities: ['spike'] })
  mockStart.mockResolvedValue(undefined)
  mockGet.mockResolvedValue([
    { id: 'spike', category: 'LOAD', critical: true, runs: [] },
    {
      id: 'zero-downtime-deploy',
      category: 'DEPLOYMENT',
      critical: true,
      requiresKubernetes: true,
      runs: [],
    },
  ])
  renderMonitor()

  const run = await screen.findByRole('button', { name: 'Run Traffic spike' })
  await waitFor(() => expect(run).toBeEnabled())
  expect(screen.getByRole('button', { name: 'Run Zero-downtime deploy' })).toBeDisabled()
  expect(screen.getByText('Needs a Kubernetes environment')).toBeInTheDocument()

  await userEvent.click(run)
  expect(mockStart).toHaveBeenCalledWith('spike')
})

it('keeps cached scenarios with a stale warning when a later poll fails', async () => {
  mockGet
    .mockResolvedValueOnce([{ id: 'spike', category: 'LOAD', critical: true, runs: [] }])
    .mockRejectedValue(new Error('500'))
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <ReliabilityMonitor />
    </QueryClientProvider>
  )
  await screen.findByRole('heading', { name: 'Traffic spike' })

  await act(() => client.refetchQueries({ queryKey: ['reliability'], exact: true }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Scenario results are stale')
  expect(screen.getByRole('heading', { name: 'Traffic spike' })).toBeInTheDocument()
})

it('shows the error page when results never loaded', async () => {
  mockGet.mockRejectedValue(new Error('500'))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ReliabilityMonitor />
    </QueryClientProvider>
  )

  expect(await screen.findByRole('alert')).toHaveTextContent('could not load the results')
})

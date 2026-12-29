import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nProvider } from '@/i18n'
import { ReliabilityMonitor } from '../reliability-monitor'

const mockGet = jest.fn()
const mockRunner = jest.fn()
const mockStart = jest.fn()
jest.mock('@/reliability/reliability-api', () => ({
  reliabilityKey: ['reliability'],
  runnerKey: ['reliability', 'runner'],
  getReliability: () => mockGet(),
  getRunner: () => mockRunner(),
  startRun: (scenarioId: string, params: unknown) => mockStart(scenarioId, params),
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

const spike = {
  id: 'spike',
  category: 'LOAD',
  critical: true,
  checks: [
    { name: 'errorRate', expected: '<= 1.0%' },
    { name: 'p95Latency', expected: '<= 500 ms' },
  ],
  runs: [],
}
const deploy = {
  id: 'zero-downtime-deploy',
  category: 'DEPLOYMENT',
  critical: false,
  requiresKubernetes: true,
  checks: [{ name: 'zeroFailedRequests', expected: '0 failed' }],
  runs: [],
}
const slowSpike = {
  ...spike,
  runs: [
    {
      runId: 'r1',
      status: 'FAILED',
      progress: 100,
      target: 'http://lab',
      startedAt: '2026-12-23T10:00:00Z',
      metrics: { requests: 1800 },
      checks: [
        { name: 'errorRate', expected: '<= 1.0%', actual: '0.0%', passed: true },
        { name: 'p95Latency', expected: '<= 500 ms', actual: '1234.3 ms', passed: false },
      ],
    },
  ],
}

it('opens the failing test and explains each measurement against its limit', async () => {
  mockGet.mockResolvedValue([deploy, slowSpike])
  renderMonitor()

  expect(await screen.findByRole('heading', { name: 'Traffic spike' })).toBeInTheDocument()
  const latency = screen.getByRole('row', { name: /^p95 latency/ })
  expect(latency).toHaveTextContent('at most 500 ms')
  expect(latency).toHaveTextContent('1,234.3 ms')
  expect(latency).toHaveTextContent('2.5 times the limit')
  expect(latency).toHaveTextContent('many customers wait a long time')
  expect(screen.getByRole('row', { name: /^Failed requests/ })).toHaveTextContent('Passed')
  expect(screen.getByRole('button', { name: /Zero-downtime deploy/ })).toHaveTextContent('Not run')
})

it('shows what a test needs before it has ever run', async () => {
  mockGet.mockResolvedValue([slowSpike, deploy])
  renderMonitor()

  await userEvent.click(await screen.findByRole('button', { name: /Zero-downtime deploy/ }))

  expect(screen.getByRole('heading', { name: 'Zero-downtime deploy' })).toBeInTheDocument()
  const row = screen.getByRole('row', { name: /^Failed requests during the release/ })
  expect(row).toHaveTextContent('no failed requests')
  expect(row).toHaveTextContent('No measurement yet')
  expect(screen.getByText('Needs a Kubernetes cluster before it can run.')).toBeInTheDocument()
})

it('finds tests by name without accents and filters by result', async () => {
  mockGet.mockResolvedValue([slowSpike, deploy])
  render(
    <I18nProvider initialLocale="vi">
      <QueryClientProvider client={new QueryClient()}>
        <ReliabilityMonitor />
      </QueryClientProvider>
    </I18nProvider>
  )
  const search = await screen.findByRole('searchbox', { name: 'Tìm bài' })
  const list = within(screen.getByRole('region', { name: 'Danh sách bài kiểm tra' }))

  await userEvent.type(search, 'dot bien')
  expect(list.getAllByRole('button')).toHaveLength(1)
  expect(list.getByRole('button')).toHaveTextContent('Tăng tải đột biến')

  await userEvent.clear(search)
  await userEvent.selectOptions(list.getByRole('combobox', { name: 'Kết quả' }), 'NOT_RUN')
  expect(list.getByRole('button')).toHaveTextContent('Phát hành không gián đoạn')

  await userEvent.type(search, 'zzz')
  expect(list.queryByRole('button')).not.toBeInTheDocument()
  expect(list.getByRole('status')).toHaveTextContent('Không có bài nào khớp')
})

it('warns about the effect and starts the run only after confirmation', async () => {
  mockRunner.mockResolvedValue({ enabled: true, online: true, capabilities: ['spike'] })
  mockStart.mockResolvedValue(undefined)
  mockGet.mockResolvedValue([spike, deploy])
  renderMonitor()

  const run = await screen.findByRole('button', { name: 'Run Traffic spike' })
  await waitFor(() => expect(run).toBeEnabled())
  await userEvent.click(run)
  const dialog = within(screen.getByRole('dialog', { name: 'Run “Traffic spike”?' }))
  expect(dialog.getByText(/Creates heavy load/)).toBeInTheDocument()
  await userEvent.click(dialog.getByRole('button', { name: 'Not now' }))
  expect(mockStart).not.toHaveBeenCalled()

  await userEvent.click(run)
  await userEvent.click(screen.getByRole('button', { name: 'Run now' }))
  expect(mockStart).toHaveBeenCalledWith('spike', {})
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('validates the settings and starts the run with the chosen services and numbers', async () => {
  mockRunner.mockResolvedValue({ enabled: true, online: true, capabilities: ['cpu-saturation'] })
  mockStart.mockResolvedValue(undefined)
  mockGet.mockResolvedValue([
    {
      ...spike,
      id: 'cpu-saturation',
      category: 'RESOURCE',
      parameters: {
        services: {
          options: ['catalog-pricing-service', 'payment-service'],
          defaults: ['catalog-pricing-service'],
        },
        numbers: [{ name: 'cpuWorkers', min: 1, max: 8, default: 4 }],
      },
    },
  ])
  renderMonitor()

  const run = await screen.findByRole('button', { name: 'Run CPU saturation' })
  await waitFor(() => expect(run).toBeEnabled())
  await userEvent.click(run)
  const dialog = within(screen.getByRole('dialog'))
  const workers = dialog.getByRole('spinbutton', { name: 'CPU busy loops' })
  await userEvent.clear(workers)
  await userEvent.type(workers, '9')
  await userEvent.click(dialog.getByRole('button', { name: 'Run now' }))
  expect(dialog.getByText('Enter a number from 1 to 8.')).toBeInTheDocument()
  expect(workers).toHaveFocus()
  expect(mockStart).not.toHaveBeenCalled()

  await userEvent.clear(workers)
  await userEvent.type(workers, '2')
  await userEvent.click(dialog.getByRole('checkbox', { name: /^Payments/ }))
  await userEvent.click(dialog.getByRole('button', { name: 'Run now' }))
  expect(mockStart).toHaveBeenCalledWith('cpu-saturation', {
    services: ['catalog-pricing-service', 'payment-service'],
    cpuWorkers: 2,
  })
})

it('says the open test itself is running and keeps the keyboard on its title', async () => {
  const running = { ...slowSpike.runs[0], runId: 'r2', status: 'RUNNING', progress: 40 }
  mockRunner.mockResolvedValue({ enabled: true, online: true, capabilities: ['spike'] })
  mockGet.mockResolvedValue([spike])
  mockStart.mockImplementation(async () => {
    mockGet.mockResolvedValue([{ ...spike, runs: [running] }])
  })
  renderMonitor()

  const run = await screen.findByRole('button', { name: 'Run Traffic spike' })
  await waitFor(() => expect(run).toBeEnabled())
  await userEvent.click(run)
  await userEvent.click(screen.getByRole('button', { name: 'Run now' }))

  expect(await screen.findByText('This test is running')).toBeInTheDocument()
  expect(screen.getByRole('progressbar')).toHaveValue(40)
  expect(screen.getByRole('heading', { name: 'Traffic spike' })).toHaveFocus()
})

it('blocks a test the connected runner cannot run', async () => {
  mockRunner.mockResolvedValue({ enabled: true, online: true, capabilities: ['spike'] })
  mockGet.mockResolvedValue([deploy])
  renderMonitor()

  expect(await screen.findAllByText('Needs a Kubernetes environment')).not.toHaveLength(0)
  expect(screen.getByRole('button', { name: 'Run Zero-downtime deploy' })).toBeDisabled()
})

it('keeps cached scenarios with a stale warning when a later poll fails', async () => {
  mockGet.mockResolvedValueOnce([spike]).mockRejectedValue(new Error('500'))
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

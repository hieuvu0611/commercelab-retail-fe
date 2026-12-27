import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { I18nProvider } from '@/i18n'
import type { LiveSnapshot } from '@/reliability/reliability-api'
import { LiveMonitor } from '../live-monitor'

const mockLive = jest.fn()
jest.mock('@/reliability/reliability-api', () => ({
  liveKey: ['reliability-live'],
  getLive: () => mockLive(),
}))

const since = '2026-12-23T10:00:00Z'
const snapshot: LiveSnapshot = {
  generatedAt: '2026-12-23T10:05:00Z',
  intervalSeconds: 2,
  limits: {
    errorRatePct: 5,
    p95Ms: 500,
    outboxOldestSeconds: 30,
    minRequests: 10,
    windowSeconds: 5,
  },
  services: [
    {
      id: 'api-gateway',
      status: 'UP',
      since,
      windowRequests: 0,
      rps: 0,
      errorRatePct: null,
      p95Ms: 120,
      outboxPending: null,
      outboxOldestSeconds: null,
    },
    {
      id: 'payment-service',
      status: 'UNKNOWN',
      since,
      windowRequests: null,
      rps: null,
      errorRatePct: null,
      p95Ms: null,
      outboxPending: 7,
      outboxOldestSeconds: 30,
    },
  ],
  dependencies: [{ id: 'postgres', status: 'DOWN', since }],
  series: [{ at: since, rps: 1, errorRatePct: 2, p95Ms: 120 }],
  incidents: [
    {
      id: 'i2',
      kind: 'SLOW',
      target: 'catalog-pricing-service',
      startedAt: '2026-12-23T10:03:00Z',
      resolvedAt: '2026-12-23T10:03:10Z',
    },
    {
      id: 'i1',
      kind: 'DOWN',
      target: 'postgres',
      startedAt: '2026-12-23T10:02:00Z',
      resolvedAt: null,
    },
  ],
}

function renderLive(locale: 'en' | 'vi' = 'en') {
  const client = new QueryClient()
  return render(
    <I18nProvider initialLocale={locale}>
      <QueryClientProvider client={client}>
        <LiveMonitor />
      </QueryClientProvider>
    </I18nProvider>
  )
}

const openDetails = () =>
  fireEvent.click(screen.getByRole('button', { name: /live measurements|số đo trực tiếp/ }))

const advance = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms))

beforeEach(() => {
  jest.useFakeTimers()
  mockLive.mockReset()
})
afterEach(() => {
  onlineManager.setOnline(true)
  jest.useRealTimers()
})

it('names what is down and keeps the measurements closed until asked', async () => {
  mockLive.mockResolvedValue(snapshot)
  renderLive()
  await advance(0)

  expect(screen.getByText('Outage')).toBeInTheDocument()
  expect(screen.getByText(/^Down: PostgreSQL\./)).toBeInTheDocument()
  expect(screen.queryByRole('table')).not.toBeInTheDocument()

  openDetails()
  expect(screen.getByRole('table', { name: 'Services' })).toBeInTheDocument()
  expect(screen.getAllByRole('img')).toHaveLength(2)
  expect(
    within(screen.getByRole('listitem', { name: 'PostgreSQL' })).getByText('Down')
  ).toBeVisible()
})

it('judges each service against the limits sent by the backend', async () => {
  const [gateway] = snapshot.services
  mockLive.mockResolvedValue({
    ...snapshot,
    services: [
      { ...gateway, windowRequests: 100, rps: 20, errorRatePct: 0, p95Ms: 742 },
      {
        ...gateway,
        id: 'notification-service',
        windowRequests: 9,
        rps: 2,
        errorRatePct: 100,
        p95Ms: 900,
      },
      {
        ...gateway,
        id: 'order-checkout-service',
        windowRequests: 100,
        rps: 20,
        errorRatePct: 0,
        p95Ms: 90,
        outboxOldestSeconds: 48,
      },
      {
        ...gateway,
        id: 'iam-auth-service',
        windowRequests: 100,
        rps: 20,
        errorRatePct: 5,
        p95Ms: 500,
      },
      snapshot.services[1],
    ],
  })
  renderLive()
  await advance(0)
  openDetails()

  const row = (name: RegExp) => screen.getByRole('row', { name })
  expect(screen.getByRole('columnheader', { name: /p95 latency\s*at most 500 ms/ })).toBeVisible()
  expect(row(/Entry gateway/)).toHaveTextContent('Over the limit: p95 latency')
  expect(row(/Entry gateway/)).toHaveTextContent('742 ms, over the limit')
  expect(row(/^Notifications/)).toHaveTextContent('too little traffic to judge')
  expect(row(/^Payments/)).toHaveTextContent('Could not be read')
  expect(row(/^Payments/)).toHaveTextContent('No data')
  expect(row(/^Orders/)).toHaveTextContent('Over the limit: Longest wait')
  expect(row(/^Sign-in/)).toHaveTextContent('Normal')
})

it('lists open incidents first with their duration', async () => {
  mockLive.mockResolvedValue(snapshot)
  renderLive()
  await advance(0)
  openDetails()

  const items = within(screen.getByRole('list', { name: 'Incident timeline' })).getAllByRole(
    'listitem'
  )
  expect(items[0]).toHaveTextContent('Open')
  expect(items[0]).toHaveTextContent('Down')
  expect(items[0]).toHaveTextContent('3m 0s')
  expect(items[1]).toHaveTextContent('Resolved')
  expect(items[1]).toHaveTextContent('Slow responses')
  expect(items[1]).toHaveTextContent('10s')
})

it('translates every incident kind', async () => {
  const kinds = ['DOWN', 'RESTART', 'ERRORS', 'SLOW', 'BACKLOG'] as const
  mockLive.mockResolvedValue({
    ...snapshot,
    incidents: kinds.map((kind) => ({ ...snapshot.incidents[1], id: kind, kind })),
  })
  renderLive('vi')
  await advance(0)
  openDetails()

  const timeline = screen.getByRole('list', { name: 'Dòng thời gian sự cố' })
  expect(timeline).not.toHaveTextContent('reliability.live')
  for (const label of ['Ngừng', 'Khởi động lại', 'Nhiều lỗi', 'Phản hồi chậm', 'chờ gửi quá lâu'])
    expect(timeline).toHaveTextContent(label)
})

it('keeps the last snapshot and reports its age when polling fails', async () => {
  mockLive.mockResolvedValueOnce(snapshot).mockRejectedValue(new Error('boom'))
  renderLive()
  await advance(0)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()

  await advance(2100)
  expect(screen.getByRole('alert')).toHaveTextContent('Live data is stale')
  expect(screen.getByText('Last known state')).toBeInTheDocument()

  await advance(10_000)
  expect(screen.getByText('Last update 12s ago')).toBeInTheDocument()
})

it('keeps polling the local backend when the browser reports it is offline', async () => {
  mockLive.mockResolvedValueOnce(snapshot).mockRejectedValue(new Error('boom'))
  renderLive()
  await advance(0)

  act(() => onlineManager.setOnline(false))
  await advance(2100)

  expect(mockLive).toHaveBeenCalledTimes(2)
  expect(screen.getByRole('alert')).toHaveTextContent('Live data is stale')
})

it('shows a steady error while there has never been a snapshot', async () => {
  mockLive.mockRejectedValueOnce(new Error('boom')).mockReturnValue(new Promise(() => {}))
  renderLive()
  await advance(0)
  expect(screen.getByRole('alert')).toHaveTextContent('could not load live data')

  await advance(2000)
  expect(mockLive).toHaveBeenCalledTimes(2)
  expect(screen.getByRole('alert')).toHaveTextContent('could not load live data')
})

it.each([
  ['en', 'No traffic yet'],
  ['vi', 'Chưa có lưu lượng'],
] as const)(
  'says in %s there is no traffic instead of drawing an empty chart',
  async (locale, text) => {
    mockLive.mockResolvedValue({
      ...snapshot,
      series: [{ at: since, rps: 0, errorRatePct: null, p95Ms: null }],
    })
    renderLive(locale)
    await advance(0)
    openDetails()

    expect(screen.getAllByText(text)).toHaveLength(2)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  }
)

it.each([
  ['en', 'Catalog and prices (one instance)'],
  ['vi', 'Danh mục và giá (một bản)'],
] as const)('names a lost instance in %s while the service stays up', async (locale, name) => {
  const [gateway] = snapshot.services
  mockLive.mockResolvedValue({
    ...snapshot,
    services: [gateway, { ...gateway, id: 'catalog-pricing-service' }],
    dependencies: [],
    incidents: [
      { ...snapshot.incidents[1], kind: 'DOWN', target: 'catalog-pricing-service replica' },
    ],
  })
  renderLive(locale)
  await advance(0)

  expect(screen.getByText((text) => text.includes(name))).toBeInTheDocument()
})

import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, within } from '@testing-library/react'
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
  services: [
    {
      id: 'api-gateway',
      status: 'UP',
      since,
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
      target: 'catalog-service',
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

const advance = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms))

beforeEach(() => {
  jest.useFakeTimers()
  mockLive.mockReset()
})
afterEach(() => {
  onlineManager.setOnline(true)
  jest.useRealTimers()
})

it('shows state, metrics and dashes for missing values', async () => {
  mockLive.mockResolvedValue(snapshot)
  renderLive()
  await advance(0)

  expect(screen.getByText('Outage')).toBeInTheDocument()
  const gateway = within(screen.getByRole('listitem', { name: 'api-gateway' }))
  expect(gateway.getByText('Up')).toBeInTheDocument()
  expect(gateway.getByText('Requests/s').nextSibling).toHaveTextContent(/^0$/)
  expect(gateway.getByText('Error rate (%)').nextSibling).toHaveTextContent('—')
  const payment = within(screen.getByRole('listitem', { name: 'payment-service' }))
  expect(payment.getByText('Unknown')).toBeInTheDocument()
  expect(payment.getByText('Outbox pending').nextSibling).toHaveTextContent('7')
  expect(within(screen.getByRole('listitem', { name: 'postgres' })).getByText('Down')).toBeVisible()
  expect(screen.getAllByRole('img')).toHaveLength(2)
})

it('lists open incidents first with their duration', async () => {
  mockLive.mockResolvedValue(snapshot)
  renderLive()
  await advance(0)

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

  const timeline = screen.getByRole('list', { name: 'Dòng thời gian sự cố' })
  expect(timeline).not.toHaveTextContent('reliability.live')
  for (const label of ['Ngừng', 'Khởi động lại', 'Nhiều lỗi', 'Phản hồi chậm', 'Tồn đọng'])
    expect(timeline).toHaveTextContent(label)
})

it('keeps the last snapshot and reports its age when polling fails', async () => {
  mockLive.mockResolvedValueOnce(snapshot).mockRejectedValue(new Error('boom'))
  renderLive()
  await advance(0)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()

  await advance(2100)
  expect(screen.getByRole('alert')).toHaveTextContent('Live data is stale')
  expect(screen.getByRole('listitem', { name: 'api-gateway' })).toBeInTheDocument()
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
] as const)('says in %s there is no traffic instead of drawing an empty chart', async (locale, text) => {
  mockLive.mockResolvedValue({
    ...snapshot,
    series: [{ at: since, rps: 0, errorRatePct: null, p95Ms: null }],
  })
  renderLive(locale)
  await advance(0)

  expect(screen.getAllByText(text)).toHaveLength(2)
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
})

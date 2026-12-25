import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

let sessionState: { data: unknown; status: string } = { data: null, status: 'unauthenticated' }
jest.mock('next-auth/react', () => ({ useSession: () => sessionState }))

import { I18nProvider } from '@/i18n'
import { NotificationBell } from '../notification-bell'
import { SessionNotificationBell } from '../session-notification-bell'
import { getMockNotificationState } from '@/notifications/mock-notifications'

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>)
}

describe('NotificationBell (P11-T06)', () => {
  const prevMockMode = process.env.NEXT_PUBLIC_MOCK_MODE

  beforeAll(() => {
    process.env.NEXT_PUBLIC_MOCK_MODE = 'true'
  })

  afterAll(() => {
    process.env.NEXT_PUBLIC_MOCK_MODE = prevMockMode
  })

  beforeEach(() => {
    // Reset mock state
    const s = getMockNotificationState()
    s.items.set('test-user', [
      {
        notificationId: 'N-1',
        eventId: 'E-1',
        recipientId: 'test-user',
        channel: 'IN_APP',
        category: 'ORDER_CONFIRMED',
        title: 'Order Confirmed',
        message: 'Your order O-001 is being packed',
        isRead: false,
        createdAt: new Date().toISOString(),
      },
    ])
  })

  it('renders the notification bell and displays the unread badge', async () => {
    renderWithClient(<NotificationBell recipientId="test-user" />)

    const bellBtn = screen.getByRole('button', { name: /Notifications/i })
    expect(bellBtn).toBeInTheDocument()

    await waitFor(() => {
      const badge = screen.getByTestId('notification-badge')
      expect(badge).toHaveTextContent('1')
    })
  })

  it('opens dialog on click and displays notification list', async () => {
    renderWithClient(<NotificationBell recipientId="test-user" />)

    const bellBtn = screen.getByRole('button', { name: /Notifications/i })
    fireEvent.click(bellBtn)

    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: /Notification inbox/i })).toBeInTheDocument()
      expect(screen.getByText('Order Confirmed')).toBeInTheDocument()
      expect(screen.getByText('Your order O-001 is being packed')).toBeInTheDocument()
    })
  })

  it('words a notification in Vietnamese from its code', async () => {
    getMockNotificationState().items.set('test-user', [
      {
        notificationId: 'N-2',
        eventId: 'E-2',
        recipientId: 'test-user',
        channel: 'IN_APP',
        category: 'ORDER',
        title: 'Order confirmed',
        message: 'Order O-001 is confirmed.',
        metadata: { orderId: 'O-001', code: 'ORDER_CONFIRMED' },
        isRead: false,
        createdAt: new Date().toISOString(),
      },
    ])
    renderWithClient(
      <I18nProvider initialLocale="vi">
        <NotificationBell recipientId="test-user" />
      </I18nProvider>
    )

    fireEvent.click(screen.getByRole('button', { name: /Thông báo/i }))

    expect(await screen.findByText('Đơn O-001 đã được xác nhận.')).toBeInTheDocument()
    expect(screen.getByText('Đơn hàng đã xác nhận')).toBeInTheDocument()
    expect(screen.getByText('Đơn hàng')).toBeInTheDocument()
  })

  it('marks all notifications as read when clicking "Mark all read"', async () => {
    renderWithClient(<NotificationBell recipientId="test-user" />)

    const bellBtn = screen.getByRole('button', { name: /Notifications/i })
    fireEvent.click(bellBtn)

    await waitFor(() => {
      expect(screen.getByText('Mark all read')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByText('Mark all read'))

    await waitFor(() => {
      expect(screen.queryByTestId('notification-badge')).not.toBeInTheDocument()
    })
  })

  it('SessionNotificationBell renders nothing while signed out and renders for authenticated user', async () => {
    sessionState = { data: null, status: 'unauthenticated' }
    const { rerender } = renderWithClient(<SessionNotificationBell />)
    expect(screen.queryByRole('button', { name: /Notifications/i })).not.toBeInTheDocument()

    sessionState = {
      data: { user: { id: 'test-user', name: 'Test User' } },
      status: 'authenticated',
    }
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    rerender(
      <QueryClientProvider client={client}>
        <SessionNotificationBell />
      </QueryClientProvider>
    )
    expect(screen.getByRole('button', { name: /Notifications/i })).toBeInTheDocument()
  })
})

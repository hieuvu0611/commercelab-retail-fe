import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nProvider } from '@/i18n/context'
import { ApiError } from '@/services/api/api-error'
import AuditLogPage from '@/app/admin/(protected)/audit-log/page'

const getMock = jest.fn()
const pushMock = jest.fn()
let search = ''
let roles: string[] = []

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { roles } }, status: 'authenticated' }),
}))
jest.mock('next/navigation', () => ({
  usePathname: () => '/admin/audit-log',
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => new URLSearchParams(search),
}))
jest.mock('@/services/api/clients', () => ({
  backofficeApi: { get: (...args: unknown[]) => getMock(...args) },
}))

const ENTRY = {
  id: 'IAM-7',
  source: 'IAM',
  event: 'LOGIN_SUCCESS',
  actorUserId: 'user-lan',
  targetId: 'user-lan',
  outcome: 'SUCCESS',
  reason: 'asked by ***67',
  detail: {},
  at: '2026-12-01T08:00:00Z',
}

function answer(items: unknown[], total = items.length, pageCount = 1) {
  getMock.mockResolvedValue({ data: items, metadata: { total, page: 1, pageCount, limit: 25 } })
}

function renderPage(locale: 'en' | 'vi' = 'en') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <I18nProvider initialLocale={locale}>
      <QueryClientProvider client={client}>
        <AuditLogPage />
      </QueryClientProvider>
    </I18nProvider>
  )
}

const requestedParams = () => getMock.mock.calls.at(-1)?.[1].params

describe('audit log screen', () => {
  beforeEach(() => {
    getMock.mockReset()
    pushMock.mockReset()
    search = ''
    roles = ['ACCESS_ADMIN']
  })

  it('shows the entries of the first page of sign-in events', async () => {
    answer([ENTRY])
    renderPage()

    const row = (await screen.findByText('LOGIN_SUCCESS')).closest('tr') as HTMLElement
    expect(within(row).getAllByText('user-lan')).toHaveLength(2)
    expect(within(row).getByText('Success')).toBeInTheDocument()
    expect(within(row).getByText('asked by ***67')).toBeInTheDocument()
    expect(getMock.mock.calls[0][0]).toBe('/backoffice/audit-logs')
    expect(requestedParams()).toEqual({ source: 'IAM', page: 1, limit: 25 })
  })

  it.each([
    ['en', 'REJECTED', 'Rejected'],
    ['en', 'PENDING', 'Pending'],
    ['en', 'FAILURE', 'Failure'],
    ['en', 'BLOCKED', 'Blocked'],
    ['vi', 'REJECTED', 'Bị từ chối'],
    ['vi', 'PENDING', 'Đang chờ'],
  ] as const)('shows in %s the outcome %s as %s', async (locale, outcome, shown) => {
    answer([{ ...ENTRY, outcome }])
    renderPage(locale)

    expect(await screen.findByRole('cell', { name: shown })).toBeInTheDocument()
  })

  it('offers the history of exception cases as a source', async () => {
    search = 'source=CASES'
    answer([ENTRY])
    renderPage()

    await screen.findByText('LOGIN_SUCCESS')
    expect(screen.getByRole('option', { name: 'Exception cases' })).toHaveValue('CASES')
    expect(screen.getByLabelText('Source')).toHaveValue('CASES')
  })

  it('sends the filters of the URL, including the whole of the last day', async () => {
    search =
      'source=APPROVAL&actorId=lead&event=APPROVAL_APPROVED&from=2026-12-01&to=2026-12-02&page=2'
    answer([ENTRY])
    renderPage()

    await screen.findByText('LOGIN_SUCCESS')
    expect(requestedParams()).toEqual({
      source: 'APPROVAL',
      actorId: 'lead',
      event: 'APPROVAL_APPROVED',
      from: new Date(2026, 11, 1).toISOString(),
      to: new Date(2026, 11, 3).toISOString(),
      page: 2,
      limit: 25,
    })
    expect(screen.getByLabelText('Person ID')).toHaveValue('lead')
    expect(screen.getByLabelText('Source')).toHaveValue('APPROVAL')
  })

  it('puts applied filters in the URL and starts again at the first page', async () => {
    search = 'page=3'
    answer([ENTRY])
    renderPage()
    const user = userEvent.setup()

    await user.selectOptions(await screen.findByLabelText('Source'), 'RETURNS')
    await user.type(screen.getByLabelText('Person ID'), ' staff-1 ')
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(pushMock).toHaveBeenCalledWith('/admin/audit-log?source=RETURNS&actorId=staff-1')
  })

  it('clears every filter with Reset', async () => {
    search = 'source=RETURNS&event=X'
    answer([])
    renderPage()

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Reset' }))

    expect(pushMock).toHaveBeenCalledWith('/admin/audit-log')
  })

  it('pages with Previous and Next while keeping the filters', async () => {
    search = 'event=LOGIN_FAILED&page=2'
    answer([ENTRY], 60, 3)
    renderPage()
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Next' }))
    expect(pushMock).toHaveBeenLastCalledWith('/admin/audit-log?event=LOGIN_FAILED&page=3')
    await user.click(screen.getByRole('button', { name: 'Previous' }))
    expect(pushMock).toHaveBeenLastCalledWith('/admin/audit-log?event=LOGIN_FAILED')
  })

  it('says when nothing matches', async () => {
    answer([])
    renderPage()

    expect(await screen.findByText('No audit entries')).toBeInTheDocument()
  })

  it('shows an error with Retry and no rows when the source cannot be read', async () => {
    getMock.mockRejectedValueOnce(
      new ApiError({ kind: 'http', status: 503, code: 'SERVICE_UNAVAILABLE', message: 'x' })
    )
    renderPage()

    const retry = await screen.findByRole('button', { name: 'Retry' })
    expect(screen.getByRole('alert')).toHaveTextContent('We could not load the audit log.')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    answer([ENTRY])
    await userEvent.setup().click(retry)

    await waitFor(() => expect(screen.getByRole('table')).toBeInTheDocument())
  })

  it('explains the missing permission and asks for nothing', () => {
    roles = ['SUPPORT_AGENT']
    renderPage()

    expect(screen.getByText(/don't have permission to see the audit log/i)).toBeInTheDocument()
    expect(getMock).not.toHaveBeenCalled()
  })
})

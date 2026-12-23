import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '@/services/api/api-error'
import { RoleRequestsPanel } from '../role-requests-panel'

const getMock = jest.fn()
const postMock = jest.fn()
let currentUserId = 'mgr-ops'

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: currentUserId } }, status: 'authenticated' }),
}))
jest.mock('@/services/api/clients', () => ({
  storefrontApi: {
    get: (...args: unknown[]) => getMock(...args),
    post: (...args: unknown[]) => postMock(...args),
  },
}))

const REQUEST = {
  requestId: 'rgr-1',
  targetUserId: 'usr-lead',
  targetName: 'New Lead',
  targetEmail: 'lead@commercelab.vn',
  grants: [{ role: 'FINANCE_MGR' }],
  reason: 'promotion',
  makerUserId: 'staff-admin',
  makerName: 'Access Administrator',
  status: 'PENDING',
  createdAt: '2026-12-24T00:00:00Z',
}

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <RoleRequestsPanel />
    </QueryClientProvider>
  )
}

const approveButton = () => screen.findByRole('button', { name: 'Approve roles for New Lead' })
const rejectButton = () => screen.getByRole('button', { name: 'Reject roles for New Lead' })

beforeEach(() => {
  currentUserId = 'mgr-ops'
  getMock.mockReset().mockResolvedValue({ data: [REQUEST] })
  postMock.mockReset().mockResolvedValue({ data: {} })
})

describe('RoleRequestsPanel', () => {
  it('lists who asked for which role for whom and why', async () => {
    renderPanel()

    expect(await approveButton()).toBeEnabled()
    expect(rejectButton()).toBeEnabled()
    expect(screen.getByText('New Lead')).toBeInTheDocument()
    expect(screen.getByText('Finance manager')).toBeInTheDocument()
    expect(screen.getByText(/Access Administrator/)).toBeInTheDocument()
    expect(screen.getByText(/promotion/)).toBeInTheDocument()
    expect(getMock).toHaveBeenCalledWith('/admin/role-requests', { params: { status: 'PENDING' } })
  })

  it.each([
    ['Approve', 'APPROVE'],
    ['Reject', 'REJECT'],
  ])('sends the %s decision', async (label, action) => {
    const user = userEvent.setup()
    renderPanel()
    await approveButton()

    await user.click(screen.getByRole('button', { name: `${label} roles for New Lead` }))

    await waitFor(() =>
      expect(postMock).toHaveBeenCalledWith(
        '/admin/role-requests/rgr-1/decide',
        { action, note: '' },
        { skipUnauthorizedHandler: true }
      )
    )
  })

  it.each([
    ['the requester', 'staff-admin', /you asked for this/i],
    ['the affected user', 'usr-lead', /this request is about you/i],
  ])('does not let %s decide', async (_who, userId, explanation) => {
    currentUserId = userId
    renderPanel()

    expect(await approveButton()).toBeDisabled()
    expect(rejectButton()).toBeDisabled()
    expect(screen.getByText(explanation)).toBeInTheDocument()
  })

  it('says when a request was already closed', async () => {
    postMock.mockRejectedValue(
      new ApiError({ kind: 'http', status: 409, code: 'REQUEST_NOT_PENDING', message: 'x' })
    )
    const user = userEvent.setup()
    renderPanel()

    await user.click(await approveButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(/already closed/i)
  })

  it('says when nothing is waiting', async () => {
    getMock.mockResolvedValue({ data: [] })
    renderPanel()

    expect(await screen.findByText('No role requests are waiting.')).toBeInTheDocument()
  })
})

describe('RoleRequestsPanel password requests', () => {
  it.each([
    ['PASSWORD_RESET', 'Password reset', 'password reset'],
    ['REACTIVATE', 'Reactivation', 'reactivation'],
  ])('labels a %s request', async (action, label, noun) => {
    getMock.mockResolvedValue({ data: [{ ...REQUEST, action, grants: [] }] })
    renderPanel()

    expect(
      await screen.findByRole('button', { name: `Approve ${noun} for New Lead` })
    ).toBeEnabled()
    expect(screen.getByRole('button', { name: `Reject ${noun} for New Lead` })).toBeEnabled()
    expect(screen.getByText(label)).toBeInTheDocument()
  })
})

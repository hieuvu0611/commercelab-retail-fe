import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ApprovalsAdmin } from '../approvals-admin'
import { ExceptionCasesAdmin } from '../exception-cases-admin'
import { I18nProvider } from '@/i18n'

let sessionState = {
  data: { user: { name: 'staff-user', id: 'staff-user', roles: ['ADMIN'] } },
  status: 'authenticated',
}

// Mock next-auth
jest.mock('next-auth/react', () => ({
  useSession: () => sessionState,
}))

// Mock backoffice returns api for approvals
jest.mock('@/returns/backoffice-returns-api', () => ({
  STAFF_APPROVALS_KEY: ['staff-approvals'],
  listApprovals: jest.fn().mockResolvedValue([
    {
      id: 'APP-001',
      requestType: 'EXCEPTION_REFUND',
      referenceId: 'RMA-001',
      amountVnd: 600000,
      quantityDiff: 0,
      makerUserId: 'staff-user', // Same as current user -> Self approval forbidden
      status: 'PENDING',
      reason: 'Refund exceeds 500k limit',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'APP-002',
      requestType: 'STOCK_ADJUSTMENT',
      referenceId: 'ST-002',
      amountVnd: 500000,
      quantityDiff: -2,
      makerUserId: 'warehouse-staff', // Different user -> Can approve
      status: 'PENDING',
      reason: 'Shortage on counting',
      createdAt: new Date().toISOString(),
    },
  ]),
  decideApproval: jest.fn().mockResolvedValue({
    id: 'APP-002',
    status: 'APPROVED',
  }),
  payExceptionalRefund: jest.fn().mockResolvedValue({ refundId: 'EXR-9', status: 'PAID' }),
}))
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}))

// Mock cases api
jest.mock('@/cases/cases-api', () => ({
  CASES_KEY: ['exception-cases'],
  listExceptionCases: jest.fn().mockResolvedValue([
    {
      caseId: 'CASE-001',
      referenceId: 'PO-001',
      category: 'RECEIVING_SHORTAGE',
      status: 'OPEN_UNASSIGNED',
      ownerId: null,
      slaFirstAssignDueAt: new Date(Date.now() - 3600 * 1000).toISOString(), // Overdue
      nextActionDeadline: new Date(Date.now() + 3600 * 1000).toISOString(),
      summary: 'Damaged carton during delivery',
      createdAt: new Date(Date.now() - 7200 * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
      timeline: [
        {
          at: new Date().toISOString(),
          actor: 'qc-inspector',
          action: 'Created case',
        },
      ],
    },
  ]),
  assignExceptionCase: jest.fn().mockResolvedValue({
    caseId: 'CASE-001',
    status: 'ASSIGNED_IN_PROGRESS',
    ownerId: 'finance-an',
  }),
  addCaseNote: jest.fn().mockResolvedValue({ caseId: 'CASE-001' }),
  resolveExceptionCase: jest.fn().mockResolvedValue({
    caseId: 'CASE-001',
    status: 'RESOLVED_WITH_EVIDENCE',
  }),
}))

function renderWithClient(ui: React.ReactElement, locale: 'en' | 'vi' = 'en') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <I18nProvider initialLocale={locale}>
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    </I18nProvider>
  )
}

const VIETNAMESE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i

import { addCaseNote, assignExceptionCase, listExceptionCases, resolveExceptionCase } from '@/cases/cases-api'
import { listApprovals, payExceptionalRefund } from '@/returns/backoffice-returns-api'

describe('ApprovalsAdmin & ExceptionCasesAdmin (P11-T07)', () => {
  beforeEach(() => {
    sessionState = {
      data: { user: { name: 'staff-user', id: 'staff-user', roles: ['ADMIN'] } },
      status: 'authenticated',
    }
  })

  describe('ApprovalsAdmin (Maker != Checker)', () => {
    it('denies access for customer role without staff permission', () => {
      sessionState = {
        data: { user: { name: 'cust', id: 'cust-1', roles: ['CUSTOMER'] } },
        status: 'authenticated',
      }
      renderWithClient(<ApprovalsAdmin />)
      expect(screen.getByText(/don't have permission to review and manage approval requests/i)).toBeInTheDocument()
    })

    it('compares maker by strict user id even when display name matches', async () => {
      sessionState = {
        data: { user: { name: 'staff-user', id: 'other-checker-id', roles: ['ADMIN'] } },
        status: 'authenticated',
      }
      renderWithClient(<ApprovalsAdmin />)
      await waitFor(() => {
        expect(screen.getByText('APP-001')).toBeInTheDocument()
      })
      const approveButtons = screen.getAllByRole('button', { name: /^Approve$/ })
      expect(approveButtons[0]).not.toBeDisabled()
    })
    it('disables approval button and shows warning for self-proposed approval', async () => {
      renderWithClient(<ApprovalsAdmin />)

      await waitFor(() => {
        expect(screen.getByText('APP-001')).toBeInTheDocument()
      })

      // Self-approval warning must be present
      expect(screen.getByTestId('self-approval-warning')).toBeInTheDocument()

      // The Approve button for APP-001 must be disabled
      const approveButtons = screen.getAllByRole('button', { name: /^Approve$/ })
      expect(approveButtons[0]).toBeDisabled()
    })

    it('enables approval button for requests proposed by another maker', async () => {
      renderWithClient(<ApprovalsAdmin />)

      await waitFor(() => {
        expect(screen.getByText('APP-002')).toBeInTheDocument()
      })

      const approveButtons = screen.getAllByRole('button', { name: /^Approve$/ })
      // APP-002 is the second card
      expect(approveButtons[1]).not.toBeDisabled()
    })
  })

  describe('ApprovalsAdmin queue', () => {
    const record = (overrides: Record<string, unknown>) => ({
      id: 'APP-9', requestType: 'EXCEPTION_REFUND', referenceId: 'EXR-9', orderId: 'O-9', amountVnd: 100000,
      makerUserId: 'cskh', status: 'APPROVED', reason: 'r', createdAt: new Date().toISOString(), ...overrides,
    })

    it('names the refund types and links each row to its order or return', async () => {
      sessionState = { data: { user: { name: 'o', id: 'o', roles: ['OPS_MGR'] } }, status: 'authenticated' }
      ;(listApprovals as jest.Mock).mockResolvedValueOnce([
        record({ status: 'PENDING' }),
        record({ id: 'APP-8', requestType: 'RETURN_REFUND', referenceId: 'RET-8', orderId: undefined, status: 'EXECUTED' }),
      ])
      renderWithClient(<ApprovalsAdmin />)

      expect(await screen.findByText('Exceptional refund')).toBeInTheDocument()
      expect(screen.getByText('Return refund')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'EXR-9' })).toHaveAttribute('href', '/admin/orders/O-9')
      expect(screen.getByRole('link', { name: 'RET-8' })).toHaveAttribute('href', '/admin/returns/RET-8')
    })

    it('has a tab for executed approvals', async () => {
      renderWithClient(<ApprovalsAdmin />)
      fireEvent.click(await screen.findByRole('button', { name: 'Executed' }))

      await waitFor(() => expect(listApprovals).toHaveBeenLastCalledWith({ status: 'EXECUTED' }))
    })

    it('closes the decision dialog on Escape', async () => {
      renderWithClient(<ApprovalsAdmin />)
      await screen.findByText('APP-002')
      fireEvent.click(screen.getAllByRole('button', { name: /^Approve$/ })[1])
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('lets finance pay an approved exceptional refund', async () => {
      sessionState = { data: { user: { name: 'f', id: 'f', roles: ['FINANCE'] } }, status: 'authenticated' }
      ;(listApprovals as jest.Mock).mockResolvedValueOnce([record({})])
      renderWithClient(<ApprovalsAdmin />)

      fireEvent.click(await screen.findByRole('button', { name: 'Pay refund' }))

      await waitFor(() => expect(payExceptionalRefund).toHaveBeenCalledWith('EXR-9'))
    })

    it('does not offer payment to an approver without a finance role', async () => {
      sessionState = { data: { user: { name: 'l', id: 'l', roles: ['SUPPORT_LEAD'] } }, status: 'authenticated' }
      ;(listApprovals as jest.Mock).mockResolvedValueOnce([record({})])
      renderWithClient(<ApprovalsAdmin />)

      expect(await screen.findByText('APP-9')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Pay refund' })).not.toBeInTheDocument()
    })
  })

  describe('ExceptionCasesAdmin (Section 17)', () => {
    it('displays exception case with overdue 30-min SLA badge', async () => {
      renderWithClient(<ExceptionCasesAdmin />)

      await waitFor(() => {
        expect(screen.getByText('CASE-001')).toBeInTheDocument()
        expect(screen.getByText(/30-MINUTE ASSIGNMENT DEADLINE MISSED/i)).toBeInTheDocument()
      })
    })

    it('opens assign modal with free-text owner input and displays assignment failure alert', async () => {
      ;(assignExceptionCase as jest.Mock).mockRejectedValueOnce(new Error('Assign permission denied'))
      renderWithClient(<ExceptionCasesAdmin />)

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /^Assign owner$/ })).toBeInTheDocument()
      })

      fireEvent.click(screen.getByRole('button', { name: /^Assign owner$/ }))

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /Assign a case owner/i })).toBeInTheDocument()
      })

      const ownerInput = screen.getByLabelText(/Owner user ID/i) as HTMLInputElement
      expect(ownerInput.value).toBe('staff-user')
      fireEvent.change(ownerInput, { target: { value: 'ops-checker-9' } })
      fireEvent.click(screen.getByRole('button', { name: /Confirm assignment/i }))

      await waitFor(() => {
        expect(assignExceptionCase).toHaveBeenCalledWith('CASE-001', 'ops-checker-9', {})
        expect(screen.getAllByRole('alert')[0]).toHaveTextContent('Assign permission denied')
      })
    })

    it('lets an owner-role user hand an owned case to someone else', async () => {
      const [first] = await (listExceptionCases as jest.Mock)()
      ;(listExceptionCases as jest.Mock).mockResolvedValueOnce([
        { ...first, status: 'ASSIGNED_IN_PROGRESS', ownerId: 'finance-an' },
      ])
      renderWithClient(<ExceptionCasesAdmin />)

      fireEvent.click(await screen.findByRole('button', { name: 'Reassign' }))
      const confirm = screen.getByRole('button', { name: /Confirm assignment/i })
      expect(confirm).toBeDisabled()
      fireEvent.change(screen.getByLabelText(/Owner user ID/i), { target: { value: 'finance-an' } })
      expect(confirm).toBeDisabled()
      fireEvent.change(screen.getByLabelText(/Owner user ID/i), { target: { value: 'finance-binh' } })
      fireEvent.click(confirm)

      await waitFor(() => expect(assignExceptionCase).toHaveBeenCalledWith('CASE-001', 'finance-binh', {}))
    })

    it('words default case texts and coded errors in Vietnamese', async () => {
      const [first] = await (listExceptionCases as jest.Mock)()
      ;(listExceptionCases as jest.Mock).mockResolvedValueOnce([
        {
          ...first,
          unknowns: 'The cause of the difference has not been classified',
          unknownsCode: 'DIFFERENCE_UNCLASSIFIED',
          closureConditions: 'The supplier delivers, credits or accepts the shortage in writing',
          closureConditionsCode: 'RECEIVING_SHORTAGE',
        },
      ])
      ;(assignExceptionCase as jest.Mock).mockRejectedValueOnce(
        Object.assign(new Error('Resolve this discrepancy in the ledger first'), { code: 'LEDGER_CASE_RESOLVED' })
      )
      renderWithClient(<ExceptionCasesAdmin />, 'vi')

      expect(await screen.findByText('Chưa phân loại được nguyên nhân chênh lệch')).toBeInTheDocument()
      expect(screen.getByText('Nhà cung cấp giao bù, hoàn tiền hoặc xác nhận thiếu hàng bằng văn bản')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Phân công người phụ trách' }))
      fireEvent.click(screen.getByRole('button', { name: 'Xác nhận phân công' }))
      await waitFor(() =>
        expect(screen.getAllByRole('alert')[0]).toHaveTextContent('Chênh lệch này đã được xử lý trong sổ cái')
      )
    })

    it('shows the next action deadline and flags it once it has passed', async () => {
      const [first] = await (listExceptionCases as jest.Mock)()
      ;(listExceptionCases as jest.Mock).mockResolvedValueOnce([
        { ...first, isActionOverdue: true },
        { ...first, caseId: 'CASE-002', isActionOverdue: false },
      ])
      renderWithClient(<ExceptionCasesAdmin />)

      expect(await screen.findByText('CASE-002')).toBeInTheDocument()
      expect(screen.getAllByText(/^Next action due /)).toHaveLength(2)
      expect(screen.getAllByText('Action overdue')).toHaveLength(1)
    })

    it('adds a note with an evidence link to an open case', async () => {
      renderWithClient(<ExceptionCasesAdmin />)

      fireEvent.change(await screen.findByLabelText('Add note'), { target: { value: 'called the carrier' } })
      fireEvent.change(screen.getByLabelText('Evidence link'), { target: { value: 'https://files.example/a.pdf' } })
      fireEvent.click(screen.getByRole('button', { name: 'Save note' }))

      await waitFor(() =>
        expect(addCaseNote).toHaveBeenCalledWith('CASE-001', 'called the carrier', 'https://files.example/a.pdf', {})
      )
    })

    it('links only http evidence and shows anything else as text', async () => {
      const [first] = await (listExceptionCases as jest.Mock)()
      const at = new Date().toISOString()
      ;(listExceptionCases as jest.Mock).mockResolvedValueOnce([
        {
          ...first,
          status: 'RESOLVED_WITH_EVIDENCE',
          timeline: [
            { at, actor: 'a', action: 'x', evidenceUrl: 'javascript:alert(1)' },
            { at, actor: 'b', action: 'y', evidenceUrl: 'https://files.example/a.pdf' },
          ],
        },
      ])
      renderWithClient(<ExceptionCasesAdmin />)

      expect(await screen.findByText('javascript:alert(1)')).not.toHaveAttribute('href')
      expect(screen.getAllByRole('link')).toHaveLength(1)
      expect(screen.getByRole('link')).toHaveAttribute('href', 'https://files.example/a.pdf')
      expect(screen.queryByLabelText('Add note')).not.toBeInTheDocument()
    })

    it('shows the server message in the resolve dialog when resolving fails', async () => {
      const [first] = await (listExceptionCases as jest.Mock)()
      ;(listExceptionCases as jest.Mock).mockResolvedValueOnce([
        { ...first, status: 'ASSIGNED_IN_PROGRESS', ownerId: 'staff-user' },
      ])
      ;(resolveExceptionCase as jest.Mock).mockRejectedValueOnce(
        new Error('The warehouse case could not be closed. Try again shortly')
      )
      renderWithClient(<ExceptionCasesAdmin />)

      fireEvent.click(await screen.findByRole('button', { name: /Resolve case/i }))
      const dialog = screen.getByRole('dialog')
      fireEvent.change(within(dialog).getByLabelText(/Conclusion/i), { target: { value: 'checked' } })
      fireEvent.click(within(dialog).getByRole('button', { name: /Confirm resolution/i }))

      expect(await within(dialog).findByRole('alert')).toHaveTextContent('The warehouse case could not be closed')
    })
  })

  describe('language', () => {
    const visible = () => document.body.innerHTML

    it('shows the approvals screen and its decision dialog with no Vietnamese text in English', async () => {
      renderWithClient(<ApprovalsAdmin />)
      await screen.findByText('APP-002')
      expect(visible()).not.toMatch(VIETNAMESE)

      for (const name of ['Approve', 'Reject']) {
        fireEvent.click(screen.getAllByRole('button', { name })[1])
        expect(visible()).not.toMatch(VIETNAMESE)
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
      }
    })

    it('shows the exception cases screen and both dialogs with no Vietnamese text in English', async () => {
      const [first] = await (listExceptionCases as jest.Mock)()
      ;(listExceptionCases as jest.Mock).mockResolvedValueOnce([
        first,
        { ...first, caseId: 'CASE-002', status: 'ASSIGNED_IN_PROGRESS', ownerId: 'staff-user' },
        {
          ...first,
          caseId: 'CASE-003',
          status: 'RESOLVED_WITH_EVIDENCE',
          ownerId: 'staff-user',
          timeline: [{ at: new Date().toISOString(), actor: 'a', action: 'x', evidenceUrl: 'https://files.example/a.pdf' }],
        },
      ])
      renderWithClient(<ExceptionCasesAdmin />)
      await screen.findByText('CASE-003')
      expect(visible()).not.toMatch(VIETNAMESE)

      for (const name of ['Assign owner', 'Resolve case (attach evidence)']) {
        fireEvent.click(screen.getByRole('button', { name }))
        expect(visible()).not.toMatch(VIETNAMESE)
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
      }
    })

    it('shows the headings in Vietnamese when Vietnamese is selected', async () => {
      renderWithClient(<ApprovalsAdmin />, 'vi')
      renderWithClient(<ExceptionCasesAdmin />, 'vi')

      expect(await screen.findByRole('heading', { name: /Hàng đợi phê duyệt/i })).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: /Hồ sơ ngoại lệ/i })).toBeInTheDocument()
    })

    it('keeps the built-in sample cases in English', async () => {
      const actual = jest.requireActual<typeof import('@/cases/cases-api')>('@/cases/cases-api')
      const previous = process.env.NEXT_PUBLIC_MOCK_MODE
      process.env.NEXT_PUBLIC_MOCK_MODE = 'true'
      const samples = await actual.listExceptionCases()
      await actual.assignExceptionCase('CASE-SC09-001', 'lead')
      const resolved = await actual.resolveExceptionCase('CASE-SC11-001', 'https://files.example/a.pdf')
      process.env.NEXT_PUBLIC_MOCK_MODE = previous

      expect(JSON.stringify([...samples, resolved])).not.toMatch(VIETNAMESE)
    })
  })
})

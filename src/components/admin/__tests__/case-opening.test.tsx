import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ExceptionCasesAdmin } from '../exception-cases-admin'
import { CASE_OPENING_ROLES } from '@/configs/admin-actions'
import { I18nProvider } from '@/i18n'
import { addCaseNote, assignExceptionCase, createExceptionCase, listExceptionCases } from '@/cases/cases-api'
import type { ExceptionCase } from '@/cases/types'

let roles = ['ADMIN']

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: 'u-1', roles } }, status: 'authenticated' }),
}))

jest.mock('@/cases/cases-api', () => ({
  CASES_KEY: ['exception-cases'],
  listExceptionCases: jest.fn(),
  createExceptionCase: jest.fn(),
  assignExceptionCase: jest.fn(),
  addCaseNote: jest.fn(),
  resolveExceptionCase: jest.fn(),
}))

const item: ExceptionCase = {
  caseId: 'CASE-1',
  referenceId: 'O-1',
  category: 'DELIVERY_FAILED',
  status: 'OPEN_UNASSIGNED',
  ownerId: null,
  slaFirstAssignDueAt: '2099-01-01T00:00:00.000Z',
  nextActionDeadline: '2099-01-01T00:00:00.000Z',
  nextAction: 'Call the carrier',
  unknowns: 'Where the parcel is',
  closureConditions: 'Carrier confirms delivery',
  summary: 'Parcel not delivered',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  timeline: [],
}

const DUE_INPUT = '2099-02-03T10:30'
const DUE_ISO = new Date(DUE_INPUT).toISOString()

function show(locale: 'en' | 'vi' = 'en') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <I18nProvider initialLocale={locale}>
      <QueryClientProvider client={client}>
        <ExceptionCasesAdmin />
      </QueryClientProvider>
    </I18nProvider>
  )
}

const type = (scope: ReturnType<typeof within>, label: RegExp, value: string) =>
  fireEvent.change(scope.getByLabelText(label), { target: { value } })

describe('opening and following up exception cases', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    roles = ['ADMIN']
    ;(listExceptionCases as jest.Mock).mockResolvedValue([item])
    ;(createExceptionCase as jest.Mock).mockResolvedValue({ ...item, caseId: 'CASE-NEW' })
    ;(assignExceptionCase as jest.Mock).mockResolvedValue(item)
    ;(addCaseNote as jest.Mock).mockResolvedValue(item)
  })

  it('matches the roles the server lets open a case', () => {
    expect([...CASE_OPENING_ROLES].sort()).toEqual(
      [
        'CSKH', 'SUPPORT_AGENT', 'SUPPORT_STAFF', 'SUPPORT_LEAD', 'WAREHOUSE_STAFF', 'WAREHOUSE_MGR',
        'DELIVERY_COORD', 'FINANCE', 'FINANCE_STAFF', 'FINANCE_MGR', 'OPS_MGR', 'ADMIN',
      ].sort()
    )
  })

  it('shows what is unknown, the next action and when the case can close', async () => {
    show()

    expect(await screen.findByText('Where the parcel is')).toBeInTheDocument()
    expect(screen.getByText('Carrier confirms delivery')).toBeInTheDocument()
    expect(screen.getByText('Call the carrier')).toBeInTheDocument()
  })

  it('opens a case by hand', async () => {
    show()
    fireEvent.click(await screen.findByRole('button', { name: 'Open a case' }))
    const dialog = within(screen.getByRole('dialog'))
    fireEvent.change(dialog.getByLabelText(/Category/), { target: { value: 'DELIVERY_FAILED' } })
    type(dialog, /Reference/, 'O-7')
    type(dialog, /What happened/, 'Box crushed')
    type(dialog, /still unknown/, 'Who damaged it')
    type(dialog, /^Next action$/, 'Ask the carrier')
    type(dialog, /Due time/, DUE_INPUT)
    fireEvent.click(dialog.getByRole('button', { name: 'Open case' }))

    await waitFor(() =>
      expect(createExceptionCase).toHaveBeenCalledWith({
        category: 'DELIVERY_FAILED',
        referenceId: 'O-7',
        summary: 'Box crushed',
        unknowns: 'Who damaged it',
        nextAction: 'Ask the carrier',
        nextActionDueAt: DUE_ISO,
      })
    )
    expect(await screen.findByRole('status')).toHaveTextContent('CASE-NEW')
  })

  it('offers the screen in Vietnamese', async () => {
    show('vi')

    expect(await screen.findByRole('button', { name: 'Mở hồ sơ' })).toBeInTheDocument()
  })

  it('hides case opening from a role the server refuses', async () => {
    roles = ['ACCESS_ADMIN']
    show()

    expect(screen.queryByRole('button', { name: 'Open a case' })).not.toBeInTheDocument()
  })

  it('sends the next action and due time with the assignment', async () => {
    show()
    fireEvent.click(await screen.findByRole('button', { name: /Assign owner/ }))
    const dialog = within(screen.getByRole('dialog'))
    type(dialog, /^Next action$/, 'Ring the driver')
    type(dialog, /Due time/, DUE_INPUT)
    fireEvent.click(dialog.getByRole('button', { name: 'Confirm assignment' }))

    await waitFor(() =>
      expect(assignExceptionCase).toHaveBeenCalledWith('CASE-1', 'u-1', {
        nextAction: 'Ring the driver',
        nextActionDueAt: DUE_ISO,
      })
    )
  })

  it('moves the due time and updates the unknowns with a note', async () => {
    show()
    const note = within((await screen.findByLabelText('Add note')).closest('form')!)
    type(note, /Add note/, 'Driver called')
    type(note, /Due time/, DUE_INPUT)
    type(note, /still unknown/, 'Depot location')
    fireEvent.click(note.getByRole('button', { name: 'Save note' }))

    await waitFor(() =>
      expect(addCaseNote).toHaveBeenCalledWith('CASE-1', 'Driver called', undefined, {
        nextActionDueAt: DUE_ISO,
        unknowns: 'Depot location',
      })
    )
  })

  it('sends a ledger case to the ledger to be resolved', async () => {
    ;(listExceptionCases as jest.Mock).mockResolvedValue([
      { ...item, caseId: 'CASE-LEDGER-case_B1_1', category: 'SETTLEMENT_MISMATCH', status: 'ASSIGNED_IN_PROGRESS', ownerId: 'u-1' },
    ])
    show()

    expect(await screen.findByRole('link', { name: /ledger/i })).toHaveAttribute('href', '/admin/ledger')
    expect(screen.queryByRole('button', { name: /Resolve case/ })).not.toBeInTheDocument()
  })
  it('does not link staff without finance access to the ledger', async () => {
    roles = ['WAREHOUSE_MGR']
    ;(listExceptionCases as jest.Mock).mockResolvedValue([{ ...item, caseId: 'CASE-LEDGER-case_B1_1' }])
    show()

    expect(await screen.findByText('Finance resolves this discrepancy in the ledger')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /ledger/i })).not.toBeInTheDocument()
  })

  it('asks for what is still unknown before opening a case', async () => {
    show()
    fireEvent.click(await screen.findByRole('button', { name: 'Open a case' }))
    const dialog = within(screen.getByRole('dialog'))
    type(dialog, /Reference/, 'O-7')
    type(dialog, /What happened/, 'Box crushed')

    expect(dialog.getByRole('button', { name: 'Open case' })).toBeDisabled()
  })
})

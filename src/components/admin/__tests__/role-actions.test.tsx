import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'

let sessionState: { data: unknown; status: string }

const returnsApi = {
  getBackofficeReturn: jest.fn(),
  listApprovals: jest.fn(),
  listExceptionalRefunds: jest.fn(),
  listBackofficeReturns: jest.fn(),
}
const procurementApi = {
  listPurchaseOrders: jest.fn(),
  getPurchaseOrder: jest.fn(),
  listReceivingInspections: jest.fn(),
  listSupplierReturns: jest.fn(),
  listSuppliers: jest.fn(),
  listStocktakes: jest.fn(),
}
const listExceptionCases = jest.fn()
const getStaffOrder = jest.fn()
const listAdminPromotions = jest.fn()
const listDiscrepancyCases = jest.fn()
const listOrderShipments = jest.fn()

jest.mock('next-auth/react', () => ({ useSession: () => sessionState }))
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => '/admin',
}))
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))
jest.mock('@/returns/backoffice-returns-api', () => ({
  STAFF_APPROVALS_KEY: ['staff-approvals'],
  STAFF_RETURNS_KEY: ['staff-returns'],
  staffReturnKey: (id: string) => ['staff-return', id],
  exceptionalRefundsKey: (id: string) => ['exceptional-refunds', id],
  getBackofficeReturn: () => returnsApi.getBackofficeReturn(),
  listBackofficeReturns: () => returnsApi.listBackofficeReturns(),
  listApprovals: () => returnsApi.listApprovals(),
  listExceptionalRefunds: () => returnsApi.listExceptionalRefunds(),
}))
jest.mock('@/procurement/procurement-api', () => ({
  PURCHASE_ORDERS_KEY: ['orders'],
  SUPPLIERS_KEY: ['suppliers'],
  RECEIVING_INSPECTIONS_KEY: ['inspections'],
  SUPPLIER_RETURNS_KEY: ['supplier-returns'],
  STOCKTAKES_KEY: ['stocktakes'],
  purchaseOrderKey: (id: string) => ['order', id],
  listPurchaseOrders: () => procurementApi.listPurchaseOrders(),
  getPurchaseOrder: () => procurementApi.getPurchaseOrder(),
  listReceivingInspections: () => procurementApi.listReceivingInspections(),
  listSupplierReturns: () => procurementApi.listSupplierReturns(),
  listSuppliers: () => procurementApi.listSuppliers(),
  listStocktakes: () => procurementApi.listStocktakes(),
}))
jest.mock('@/cases/cases-api', () => ({
  CASES_KEY: ['cases'],
  listExceptionCases: () => listExceptionCases(),
}))
jest.mock('@/orders/staff-orders-api', () => ({
  STAFF_ORDERS_KEY: ['staff-orders'],
  staffOrderKey: (id: string) => ['staff-order', id],
  getStaffOrder: () => getStaffOrder(),
}))
jest.mock('@/fulfillment/shipments-api', () => ({
  listOrderShipments: () => listOrderShipments(),
}))
jest.mock('@/vouchers/promotions-api', () => ({
  PROMOTIONS_KEY: ['promotions'],
  listAdminPromotions: () => listAdminPromotions(),
}))
jest.mock('@/metrics/analytics-api', () => ({
  OLAP_ANALYTICS_KEY: ['olap'],
  fetchOlapAnalytics: () => new Promise(() => {}),
}))
jest.mock('@/finance/finance-api', () => ({
  DISCREPANCY_CASES_KEY: ['cases'],
  JOURNAL_ENTRIES_KEY: ['entries'],
  LEDGER_ACCOUNTS_KEY: ['accounts'],
  RECONCILIATION_OVERVIEW_KEY: ['overview'],
  SETTLEMENT_BATCHES_KEY: ['batches'],
  settlementLinesKey: (id: string) => ['lines', id],
  getReconciliationOverview: () => new Promise(() => {}),
  listSettlementBatches: () => new Promise(() => {}),
  listJournalEntries: () => new Promise(() => {}),
  listAccounts: () => Promise.resolve([]),
  listDiscrepancyCases: () => listDiscrepancyCases(),
}))

import { AnalyticsDashboard } from '../analytics-dashboard'
import { ApprovalsAdmin } from '../approvals-admin'
import { CampaignsAdmin } from '../campaigns-admin'
import { ExceptionCasesAdmin } from '../exception-cases-admin'
import { FinanceLedgerAdmin } from '../finance-ledger-admin'
import { OrderAdminDetail } from '../orders-admin'
import { PurchasingOrderDetail } from '../purchasing-order-detail'
import { PurchasingOrderNew } from '../purchasing-order-new'
import { PurchasingOrdersAdmin } from '../purchasing-orders-admin'
import { ReceivingAdmin } from '../receiving-admin'
import { ReturnDetailAdmin } from '../return-detail-admin'
import { ReturnsAdmin } from '../returns-admin'
import { reachableHref } from '@/configs/admin-access'
import { StocktakesAdmin } from '../stocktakes-admin'
import { SupplierReturnsAdmin } from '../supplier-returns-admin'
import { SuppliersAdmin } from '../suppliers-admin'

const ALL_ROLES = [
  'CSKH',
  'CSKH_LEAD',
  'SUPPORT_AGENT',
  'SUPPORT_STAFF',
  'SUPPORT_LEAD',
  'WAREHOUSE_STAFF',
  'WAREHOUSE_MGR',
  'SUPPLY_CHAIN_MGR',
  'DELIVERY_COORD',
  'FINANCE',
  'FINANCE_STAFF',
  'FINANCE_MGR',
  'PROCUREMENT',
  'PROCUREMENT_MGR',
  'PRODUCT_STAFF',
  'MARKETING',
  'OPS_MGR',
  'OPS_DIRECTOR',
  'ACCESS_ADMIN',
  'ADMIN',
]

const RETURN_SUPPORT = ['CSKH', 'SUPPORT_AGENT', 'SUPPORT_STAFF', 'SUPPORT_LEAD', 'OPS_MGR', 'ADMIN']
const RETURN_WAREHOUSE = ['WAREHOUSE_STAFF', 'WAREHOUSE_MGR', 'OPS_MGR', 'ADMIN']
const RETURN_REFUND = ['SUPPORT_LEAD', 'FINANCE', 'FINANCE_STAFF', 'FINANCE_MGR', 'OPS_MGR', 'ADMIN']
const CASE_OWNERS = ['SUPPORT_LEAD', 'WAREHOUSE_MGR', 'FINANCE_MGR', 'OPS_MGR', 'ADMIN']
const STOCK_HANDLERS = ['WAREHOUSE_STAFF', 'WAREHOUSE_MGR', 'ADMIN']
const PO_CREATORS = ['PROCUREMENT', 'PROCUREMENT_MGR', 'WAREHOUSE_MGR', 'OPS_MGR', 'ADMIN']
const FINANCE_APPROVERS = ['FINANCE_MGR', 'OPS_MGR', 'ADMIN']
const OLAP_SYNC = ['SUPPORT_LEAD', 'WAREHOUSE_MGR', 'FINANCE', 'FINANCE_MGR', 'OPS_MGR', 'ADMIN']
const ORDER_READERS = ['SUPPORT_AGENT', 'SUPPORT_LEAD', 'OPS_MGR', 'WAREHOUSE_MGR']
const SHIPMENT_READERS = ['WAREHOUSE_STAFF', 'WAREHOUSE_MGR', 'DELIVERY_COORD', 'OPS_MGR']
const ADJUSTMENT_READERS = ['WAREHOUSE_MGR', 'SUPPLY_CHAIN_MGR', 'OPS_MGR', 'FINANCE_MGR', 'ADMIN']
const RETURN_READERS = [
  'SUPPORT_AGENT',
  'SUPPORT_LEAD',
  'SUPPORT_STAFF',
  'WAREHOUSE_STAFF',
  'WAREHOUSE_MGR',
  'FINANCE',
  'FINANCE_MGR',
  'OPS_MGR',
  'ADMIN',
]

const signIn = (role: string, id = 'viewer') => {
  sessionState = {
    data: { user: { id, name: id, roles: [role], warehouseScopes: ['ALL'] } },
    status: 'authenticated',
  }
}

const show = (node: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {node}
    </QueryClientProvider>
  )

const settle = () => new Promise((resolve) => setTimeout(resolve, 30))

const rma = (overrides: object = {}) => ({
  returnId: 'RMA-1',
  orderId: 'O-1',
  userId: 'u-1',
  warehouseId: 'WH-HCM-01',
  status: 'REQUESTED',
  reason: 'DEFECTIVE',
  lines: [
    {
      skuId: 'BP-1',
      skuName: 'Backpack',
      quantity: 1,
      receivedQuantity: 0,
      passedQuantity: 0,
      failedQuantity: 0,
      allocatedUnitPaidVnd: 270000,
    },
  ],
  createdAt: '2026-11-16T10:00:00.000Z',
  updatedAt: '2026-11-16T10:00:00.000Z',
  refund: null,
  rejectionNote: '',
  history: [],
  ...overrides,
})

const refund = (amountVnd: number) => ({
  goodsVnd: amountVnd,
  shippingVnd: 0,
  amountVnd,
  status: 'PENDING',
})

const approval = (overrides: object = {}) => ({
  id: 'APP-1',
  rmaId: 'RMA-1',
  referenceId: 'RMA-1',
  requestType: 'RETURN_REFUND',
  amountVnd: 400_000,
  quantityDiff: 0,
  makerUserId: 'maker',
  status: 'PENDING',
  reason: 'r',
  createdAt: '2026-11-16T10:00:00.000Z',
  updatedAt: '2026-11-16T10:00:00.000Z',
  ...overrides,
})

const purchaseOrder = (overrides: object = {}) => ({
  poId: 'PO-1',
  supplierId: 'S-1',
  supplierName: 'Supplier',
  warehouseId: 'WH-HCM-01',
  status: 'PENDING_APPROVAL',
  totalAmountVnd: 15_000_000,
  createdBy: 'maker',
  notes: '',
  lines: [{ skuId: 'BP-1', orderedQty: 1, unitCostVnd: 1, receivedQty: 0, damagedQty: 0, shortQty: 0 }],
  createdAt: '2026-11-16T10:00:00.000Z',
  updatedAt: '2026-11-16T10:00:00.000Z',
  ...overrides,
})

async function presentFor(
  roles: readonly string[],
  node: () => ReactNode,
  role: 'button' | 'link',
  name: RegExp
) {
  const seen: string[] = []
  for (const held of roles) {
    signIn(held)
    show(node())
    await settle()
    if (screen.queryByRole(role, { name })) seen.push(held)
    cleanup()
  }
  return seen
}

const expectOnly = async (
  allowed: readonly string[],
  node: () => ReactNode,
  name: RegExp,
  role: 'button' | 'link' = 'button'
) => {
  const seen = await presentFor(ALL_ROLES, node, role, name)
  expect(seen).toEqual(ALL_ROLES.filter((held) => allowed.includes(held)))
}

beforeEach(() => {
  returnsApi.listApprovals.mockResolvedValue([])
  returnsApi.listExceptionalRefunds.mockResolvedValue([])
  procurementApi.listPurchaseOrders.mockResolvedValue([purchaseOrder({ status: 'APPROVED' })])
  procurementApi.listReceivingInspections.mockResolvedValue([])
  procurementApi.listSupplierReturns.mockResolvedValue([
    { returnId: 'RTV-1', supplierId: 'S-1', warehouseId: 'WH-HCM-01', status: 'DRAFT', lines: [] },
  ])
  procurementApi.listSuppliers.mockResolvedValue([])
  procurementApi.listStocktakes.mockResolvedValue([
    { stocktakeId: 'ST-1', warehouseId: 'WH-HCM-01', status: 'IN_PROGRESS', startedBy: 'x', lines: [] },
  ])
  listAdminPromotions.mockResolvedValue([])
})

const returnPage = () => <ReturnDetailAdmin rmaId="RMA-1" />
const onReturnPage = (allowed: readonly string[]) => allowed.filter((r) => RETURN_READERS.includes(r))

describe('return detail actions', () => {
  it.each([
    ['approve', /^approve return$/i, RETURN_SUPPORT, {}],
    ['reject', /reject return request/i, RETURN_SUPPORT, {}],
    ['receive', /receive parcel/i, RETURN_WAREHOUSE, {}],
    ['quality check', /submit qc/i, RETURN_WAREHOUSE, { status: 'RECEIVED' }],
    ['refund decision', /save decision/i, RETURN_SUPPORT, { status: 'QC_PASSED' }],
    ['exchange', /create replacement order/i, RETURN_SUPPORT, { status: 'QC_PASSED' }],
    [
      'refund',
      /disburse refund/i,
      RETURN_REFUND,
      { status: 'QC_PASSED', decidedAt: '2026-11-16T11:00:00.000Z', refund: refund(400_000) },
    ],
    [
      'approval request',
      /request high-value approval/i,
      RETURN_SUPPORT,
      { status: 'QC_PASSED', decidedAt: '2026-11-16T11:00:00.000Z', refund: refund(600_000) },
    ],
  ])('offers %s only to the roles the server accepts', async (_, name, allowed, overrides) => {
    returnsApi.getBackofficeReturn.mockResolvedValue(rma(overrides))
    await expectOnly(onReturnPage(allowed), returnPage, name)
  })

  it('offers the pending refund decision only to approvers of that amount', async () => {
    returnsApi.getBackofficeReturn.mockResolvedValue(rma({ status: 'QC_PASSED', refund: refund(600_000) }))
    returnsApi.listApprovals.mockResolvedValue([approval({ amountVnd: 600_000 })])
    await expectOnly(['FINANCE_MGR', 'OPS_MGR', 'ADMIN'], returnPage, /approve refund request/i)
  })

  it('links to orders only for roles that can read orders', async () => {
    returnsApi.getBackofficeReturn.mockResolvedValue(rma({ linkedOrderId: 'O-2' }))
    await expectOnly(onReturnPage(ORDER_READERS), returnPage, /^O-1$/, 'link')
    await expectOnly(onReturnPage(ORDER_READERS), returnPage, /^O-2$/, 'link')
  })
})

describe('approval decisions', () => {
  it.each([
    ['refund of 500,000', {}, ['SUPPORT_LEAD', 'OPS_MGR', 'FINANCE_MGR', 'ADMIN'], 500_000, 0],
    ['refund above 500,000', {}, ['OPS_MGR', 'FINANCE_MGR', 'ADMIN'], 500_001, 0],
    [
      'small stock adjustment',
      { requestType: 'STOCK_ADJUSTMENT' },
      ['WAREHOUSE_MGR', 'OPS_MGR', 'ADMIN'],
      2_000_000,
      -5,
    ],
    [
      'large stock adjustment',
      { requestType: 'STOCK_ADJUSTMENT' },
      ['OPS_MGR', 'FINANCE_MGR', 'ADMIN'],
      2_000_000,
      -6,
    ],
    [
      'purchase order of 20,000,000',
      { requestType: 'PURCHASE_ORDER' },
      ['PROCUREMENT_MGR', 'OPS_MGR', 'FINANCE_MGR', 'ADMIN'],
      20_000_000,
      0,
    ],
    [
      'purchase order above 20,000,000',
      { requestType: 'PURCHASE_ORDER' },
      ['OPS_MGR', 'FINANCE_MGR', 'ADMIN'],
      20_000_001,
      0,
    ],
  ])('offers decide on a %s to the right roles', async (_, type, allowed, amountVnd, quantityDiff) => {
    returnsApi.listApprovals.mockResolvedValue([approval({ ...type, amountVnd, quantityDiff })])
    await expectOnly(allowed, () => <ApprovalsAdmin />, /^approve$/i)
    await expectOnly(allowed, () => <ApprovalsAdmin />, /^reject$/i)
  })

  it('links the reference only for roles that can open the destination', async () => {
    returnsApi.listApprovals.mockResolvedValue([
      approval(),
      approval({ id: 'APP-2', requestType: 'EXCEPTION_REFUND', referenceId: 'EXR-1', orderId: 'O-9' }),
    ])
    const listed = [
      'CSKH',
      'SUPPORT_AGENT',
      'SUPPORT_STAFF',
      'SUPPORT_LEAD',
      'WAREHOUSE_MGR',
      'FINANCE',
      'FINANCE_MGR',
      'PROCUREMENT',
      'PROCUREMENT_MGR',
      'OPS_MGR',
      'ADMIN',
    ]
    const only = (allowed: string[]) => allowed.filter((r) => listed.includes(r))
    await expectOnly(only(RETURN_READERS), () => <ApprovalsAdmin />, /^RMA-1$/, 'link')
    await expectOnly(only(ORDER_READERS), () => <ApprovalsAdmin />, /^EXR-1$/, 'link')
  })
})

describe('exception case actions', () => {
  it.each([
    ['assign', /assign owner/i, 'OPEN_UNASSIGNED'],
    ['resolve', /resolve case/i, 'ASSIGNED_IN_PROGRESS'],
  ])('offers %s only to the roles the server accepts', async (_, name, status) => {
    listExceptionCases.mockResolvedValue([
      {
        caseId: 'C-1',
        referenceId: 'O-1',
        category: 'PICK_SHORTFALL',
        summary: 's',
        status,
        slaFirstAssignDueAt: '2030-01-01T00:00:00.000Z',
        nextActionDeadline: '2030-01-01T00:00:00.000Z',
        createdAt: '2026-11-16T10:00:00.000Z',
        timeline: [],
      },
    ])
    await expectOnly(CASE_OWNERS, () => <ExceptionCasesAdmin />, name)
  })
})

describe('warehouse write actions', () => {
  it.each([
    ['receive', /receive & inspect/i, () => <ReceivingAdmin />],
    ['supplier return creation', /create supplier return/i, () => <SupplierReturnsAdmin />],
    ['supplier return dispatch', /dispatch return/i, () => <SupplierReturnsAdmin />],
    ['stocktake start', /start stocktake/i, () => <StocktakesAdmin />],
    ['stocktake count', /enter counts/i, () => <StocktakesAdmin />],
  ])('offers %s only to warehouse roles', async (_, name, node) => {
    await expectOnly(STOCK_HANDLERS, node, name)
  })

  it('links to adjustments only for roles that can open them', async () => {
    procurementApi.listStocktakes.mockResolvedValue([
      { stocktakeId: 'ST-1', warehouseId: 'WH-HCM-01', status: 'SUBMITTED', startedBy: 'x', lines: [] },
    ])
    const onPage = ['WAREHOUSE_MGR', 'OPS_MGR', 'ADMIN']
    await expectOnly(
      onPage.filter((r) => ADJUSTMENT_READERS.includes(r)),
      () => <StocktakesAdmin />,
      /view adjustments/i,
      'link'
    )
  })
})

describe('purchasing actions', () => {
  it('offers order creation only to creator roles', async () => {
    await expectOnly(PO_CREATORS, () => <PurchasingOrdersAdmin />, /create purchase order/i, 'link')
  })

  it('opens the new order form only to creator roles', async () => {
    await expectOnly(PO_CREATORS, () => <PurchasingOrderNew />, /submit/i)
  })

  it('offers supplier creation only to creator roles', async () => {
    await expectOnly(PO_CREATORS, () => <SuppliersAdmin />, /add supplier/i)
  })

  it.each([
    [20_000_000, ['PROCUREMENT_MGR', 'OPS_MGR', 'OPS_DIRECTOR', 'FINANCE_MGR', 'ADMIN']],
    [20_000_001, ['OPS_MGR', 'OPS_DIRECTOR', 'FINANCE_MGR', 'ADMIN']],
  ])('offers approval of a %d order to the right roles', async (totalAmountVnd, allowed) => {
    procurementApi.getPurchaseOrder.mockResolvedValue(purchaseOrder({ totalAmountVnd }))
    await expectOnly(allowed, () => <PurchasingOrderDetail poId="PO-1" />, /^approve/i)
  })
})

describe('finance case decisions', () => {
  const review = async (role: string, id = 'viewer') => {
    listDiscrepancyCases.mockResolvedValue([
      {
        caseId: 'DC-1',
        orderId: 'O-1',
        kind: 'MISSING',
        status: 'PENDING_APPROVAL',
        expectedPayoutVnd: 1,
        actualPayoutVnd: 0,
        discrepancyVnd: 1,
        causeCategory: 'OTHER',
        proposedBy: 'maker',
        resolutionNotes: 'n',
      },
    ])
    signIn(role, id)
    const user = userEvent.setup()
    show(<FinanceLedgerAdmin />)
    await user.click(await screen.findByRole('button', { name: /^review$/i }))
  }

  it.each(['FINANCE', 'FINANCE_MGR', 'OPS_MGR', 'ADMIN'])(
    'shows %s the decision buttons only when the server accepts them',
    async (role) => {
      await review(role)
      const allowed = FINANCE_APPROVERS.includes(role)
      expect(screen.queryByRole('button', { name: /^approve$/i }) !== null).toBe(allowed)
      expect(screen.queryByRole('button', { name: /^reject$/i }) !== null).toBe(allowed)
    }
  )

  it('never offers the proposer a decision on their own proposal', async () => {
    await review('FINANCE_MGR', 'maker')
    expect(screen.queryByRole('button', { name: /^approve$/i })).not.toBeInTheDocument()
  })
})

describe('analytics sync', () => {
  it('is offered only to roles the server accepts', async () => {
    await expectOnly(OLAP_SYNC, () => <AnalyticsDashboard />, /sync clickhouse/i)
  })
})

describe('order parcels', () => {
  it('links to a shipment only for roles that can open it', async () => {
    getStaffOrder.mockResolvedValue({
      orderId: 'O-1',
      status: 'CONFIRMED',
      paymentStatus: 'CAPTURED',
      customerId: 'c',
      createdAt: '2026-11-16T10:00:00.000Z',
      lines: [],
      history: [],
      shipments: [],
      itemsSubtotalVnd: 0,
      discountVnd: 0,
      shippingFeeVnd: 0,
      totalPayableVnd: 0,
      shipTo: { recipient: 'r', phone: 'p', district: 'd', province: 'p', line1: 'l' },
    })
    listOrderShipments.mockResolvedValue([
      { shipmentId: 'SHP-1', warehouseId: 'WH-HCM-01', status: 'PACKED' },
    ])
    await expectOnly(
      ORDER_READERS.filter((r) => SHIPMENT_READERS.includes(r)),
      () => <OrderAdminDetail orderId="O-1" />,
      /^SHP-1$/,
      'link'
    )
  })
})

describe('campaign segments', () => {
  const campaign = {
    campaignId: 'P-1',
    code: 'VIP10',
    name: 'Vip',
    discountType: 'PERCENT',
    discountValue: 10,
    maxDiscountVnd: 0,
    minOrderVnd: 0,
    eligibleCategoryIds: [],
    eligibleSkuIds: [],
    customerSegment: 'VIP',
    autoApply: false,
    stackable: false,
    priority: 1,
    totalQuota: 1,
    reservedQuota: 0,
    consumedQuota: 0,
    availableQuota: 1,
    budgetVnd: 0,
    budgetReservedVnd: 0,
    budgetConsumedVnd: 0,
    perCustomerLimit: 1,
    status: 'ACTIVE',
  }

  it('does not let a new campaign target VIP customers', async () => {
    signIn('MARKETING')
    const user = userEvent.setup()
    show(<CampaignsAdmin />)
    await user.click(await screen.findByRole('button', { name: /new promotion campaign/i }))
    expect(screen.queryByRole('option', { name: /vip/i })).not.toBeInTheDocument()
  })

  it('requires another segment before an existing VIP campaign can be saved', async () => {
    listAdminPromotions.mockResolvedValue([campaign])
    signIn('MARKETING')
    const user = userEvent.setup()
    show(<CampaignsAdmin />)
    expect(await screen.findByText(/segment: vip/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^pause$/i })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /edit/i }))
    expect(screen.getByRole('option', { name: /vip/i })).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent(/choose another segment/i)
    expect(screen.getByRole('button', { name: /save/i })).toBeDisabled()
    await user.selectOptions(screen.getByRole('combobox', { name: /^segment/i }), 'ALL')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /save/i })).toBeEnabled()
  })
})

describe('page access', () => {
  it.each([
    [
      '/admin/cases',
      [
        'CSKH',
        'SUPPORT_AGENT',
        'SUPPORT_STAFF',
        'SUPPORT_LEAD',
        'WAREHOUSE_STAFF',
        'WAREHOUSE_MGR',
        'DELIVERY_COORD',
        'FINANCE',
        'FINANCE_STAFF',
        'FINANCE_MGR',
        'OPS_MGR',
        'ADMIN',
      ],
    ],
    [
      '/admin/approvals',
      [
        'CSKH',
        'SUPPORT_AGENT',
        'SUPPORT_STAFF',
        'SUPPORT_LEAD',
        'WAREHOUSE_MGR',
        'FINANCE',
        'FINANCE_MGR',
        'PROCUREMENT',
        'PROCUREMENT_MGR',
        'OPS_MGR',
        'ADMIN',
      ],
    ],
    ['/admin/returns', RETURN_READERS],
    ['/admin/ledger', ['FINANCE', 'FINANCE_MGR', 'OPS_MGR', 'ADMIN']],
  ])('opens %s only for the roles the server lets read it', (section, allowed) => {
    const seen = ALL_ROLES.filter((role) => reachableHref(section, [role]) !== null)
    expect(seen).toEqual(ALL_ROLES.filter((role) => allowed.includes(role)))
  })

  it('links a listed return to its order only for roles that can read orders', async () => {
    returnsApi.listBackofficeReturns.mockResolvedValue({ items: [rma()], total: 1 })
    await expectOnly(
      ORDER_READERS.filter((r) => RETURN_READERS.includes(r)),
      () => <ReturnsAdmin />,
      /^O-1$/,
      'link'
    )
  })
})

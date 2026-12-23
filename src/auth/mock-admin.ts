import { ROLE_OPTIONS } from '@/configs/roles'
import { applyGrants, IamError, type MockGrant, type MockState, type MockUser } from './mock-iam'

/** User administration of the mock backend (P1-T09 contract): validation, self-protection, error codes. */

export interface AdminUser {
  id: string
  email: string
  fullName: string
  phone?: string
  isActive: boolean
  roles: MockGrant[]
}

const MIN_REASON = 3
const MAX_REASON = 500

export function toAdminUser(user: MockUser): AdminUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.name,
    ...(user.phone !== undefined && { phone: user.phone }),
    isActive: user.isActive,
    roles: user.grants.map((grant) => ({
      role: grant.role,
      ...(grant.warehouseId && { warehouseId: grant.warehouseId }),
    })),
  }
}

function fail(status: number, code: string, errors?: Record<string, string[]>): never {
  throw new IamError(status, code, errors)
}

function validReason(reason: string): string[] | undefined {
  const length = reason.trim().length
  return length < MIN_REASON || length > MAX_REASON
    ? ['Reason is required (3 to 500 characters)']
    : undefined
}

/** Returns the problems of a grant list, or undefined when it is valid. */
export function grantProblems(grants: MockGrant[]): string[] | undefined {
  if (grants.length === 0) return ['At least one role is required']
  const problems: string[] = []
  const seen = new Set<string>()
  for (const grant of grants) {
    const option = ROLE_OPTIONS.find((candidate) => candidate.value === grant.role)
    if (!option) problems.push(`Unknown role ${grant.role}`)
    else if (grant.warehouseId && !option.isWarehouseRole)
      problems.push(`${grant.role} cannot be limited to a warehouse`)
    const key = `${grant.role}@${grant.warehouseId ?? ''}`
    if (seen.has(key)) problems.push(`Duplicate grant ${key}`)
    seen.add(key)
  }
  return problems.length > 0 ? problems : undefined
}

const SENSITIVE_ROLES = new Set([
  'ACCESS_ADMIN',
  'OPS_MGR',
  'FINANCE_MGR',
  'FINANCE',
  'SUPPORT_LEAD',
  'WAREHOUSE_MGR',
])
const APPROVER_ROLES = new Set(['ACCESS_ADMIN', 'OPS_MGR'])

export interface MockRoleRequest {
  requestId: string
  targetUserId: string
  targetName: string
  targetEmail: string
  action?: 'PASSWORD_RESET' | 'REACTIVATE'
  grants: MockGrant[]
  reason: string
  makerUserId: string
  makerName: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CLOSED'
  createdAt: string
  checkerUserId?: string
  decisionNote?: string
  decidedAt?: string
}

interface MockApprovals {
  requests: MockRoleRequest[]
  isBootstrapUsed: boolean
  passwords: Map<string, string>
}

const approvalsByState = new WeakMap<MockState, MockApprovals>()

function approvalsOf(state: MockState): MockApprovals {
  const existing = approvalsByState.get(state)
  if (existing) return existing
  const created: MockApprovals = { requests: [], isBootstrapUsed: false, passwords: new Map() }
  approvalsByState.set(state, created)
  return created
}

function isSameGrant(left: MockGrant, right: MockGrant): boolean {
  return left.role === right.role && (left.warehouseId ?? '') === (right.warehouseId ?? '')
}

function splitGrants(
  state: MockState,
  actorId: string,
  targetId: string,
  before: MockGrant[],
  after: MockGrant[]
): { applied: MockGrant[]; pending: MockGrant[] } {
  const pending = after.filter(
    (grant) => SENSITIVE_ROLES.has(grant.role) && !before.some((held) => isSameGrant(held, grant))
  )
  if (pending.length === 0) return { applied: after, pending }
  const approvals = approvalsOf(state)
  const hasApprover = [...state.users.values()].some(
    (user) =>
      user.isActive &&
      user.id !== actorId &&
      user.id !== targetId &&
      user.roles.some((role) => APPROVER_ROLES.has(role))
  )
  const canBootstrap =
    !approvals.isBootstrapUsed && pending.every((grant) => APPROVER_ROLES.has(grant.role))
  if (!hasApprover && !canBootstrap) fail(409, 'NO_APPROVER_AVAILABLE')
  approvals.isBootstrapUsed = true
  if (!hasApprover) return { applied: after, pending: [] }
  return { applied: after.filter((grant) => !pending.includes(grant)), pending }
}

function closePending(state: MockState, targetId: string): void {
  const approvals = approvalsOf(state)
  approvals.requests = approvals.requests.map((request) =>
    request.targetUserId === targetId && request.status === 'PENDING'
      ? { ...request, status: 'CLOSED' }
      : request
  )
}

function addRequest(
  state: MockState,
  actorId: string,
  target: MockUser,
  grants: MockGrant[],
  reason: string,
  action?: MockRoleRequest['action']
): string {
  const requestId = `rgr-mock-${++state.counter}`
  approvalsOf(state).requests.push({
    requestId,
    targetUserId: target.id,
    targetName: target.name,
    targetEmail: target.email,
    grants,
    reason,
    ...(action && { action }),
    makerUserId: actorId,
    makerName: state.users.get(actorId)?.name ?? '',
    status: 'PENDING',
    createdAt: new Date().toISOString(),
  })
  return requestId
}

function revokeSessions(state: MockState, userId: string): void {
  for (const record of state.refreshTokens.values()) {
    if (record.userId === userId) record.revoked = true
  }
}

export function adminListRoleRequests(state: MockState, status: string): MockRoleRequest[] {
  return approvalsOf(state).requests.filter((request) => request.status === status)
}

export function adminDecideRoleRequest(
  state: MockState,
  actorId: string,
  requestId: string,
  action: string,
  note: string
): MockRoleRequest {
  if (action !== 'APPROVE' && action !== 'REJECT') {
    fail(422, 'VALIDATION_FAILED', { action: ['Action must be APPROVE or REJECT'] })
  }
  const approvals = approvalsOf(state)
  const request = approvals.requests.find((item) => item.requestId === requestId)
  if (!request) fail(404, 'REQUEST_NOT_FOUND')
  if (actorId === request.makerUserId || actorId === request.targetUserId)
    fail(403, 'CANNOT_APPROVE_OWN_REQUEST')
  if (request.status !== 'PENDING') fail(409, 'REQUEST_NOT_PENDING')
  const target = state.users.get(request.targetUserId)
  const password = approvals.passwords.get(requestId)
  approvals.passwords.delete(requestId)
  if (action === 'APPROVE' && target && password) {
    applyTemporaryPassword(state, target, password)
  } else if (action === 'APPROVE' && target) {
    const added = request.grants.filter(
      (grant) => !target.grants.some((held) => isSameGrant(held, grant))
    )
    applyGrants(target, [...target.grants, ...added])
    revokeSessions(state, target.id)
  }
  const decided: MockRoleRequest = {
    ...request,
    status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
    checkerUserId: actorId,
    decisionNote: note,
    decidedAt: new Date().toISOString(),
  }
  approvals.requests = approvals.requests.map((item) => (item === request ? decided : item))
  return decided
}

export function adminListUsers(
  state: MockState,
  filter: { staffOnly: boolean; limit: number; offset: number }
): { items: AdminUser[]; total: number } {
  const requested = new Set(approvalsOf(state).requests.map((request) => request.targetUserId))
  const all = [...state.users.values()].filter(
    (user) =>
      !filter.staffOnly ||
      requested.has(user.id) ||
      user.grants.some((grant) => grant.role !== 'CUSTOMER')
  )
  return {
    items: all.slice(filter.offset, filter.offset + filter.limit).map(toAdminUser),
    total: all.length,
  }
}

export interface CreateStaffInput {
  email: string
  fullName: string
  password: string
  roles: MockGrant[]
  reason: string
}

export function adminCreateStaff(
  state: MockState,
  actorId: string,
  input: CreateStaffInput
): AdminUser & { pendingRequestId?: string } {
  const errors: Record<string, string[]> = {}
  const email = input.email.trim().toLowerCase()
  const fullName = input.fullName.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = ['Email must be a valid address']
  if (input.password.length < 10) errors.password = ['Password must be at least 10 characters']
  else if (input.password.length > 128)
    errors.password = ['Password must be at most 128 characters']
  else if (input.password.toLowerCase() === email)
    errors.password = ['Password must not be the same as the email']
  if (!fullName) errors.fullName = ['Full name is required']
  else if (fullName.length > 100) errors.fullName = ['Full name must be at most 100 characters']
  const roleProblems = grantProblems(input.roles)
  if (roleProblems) errors.roles = roleProblems
  const reasonProblems = validReason(input.reason)
  if (reasonProblems) errors.reason = reasonProblems
  if (Object.keys(errors).length > 0) fail(422, 'VALIDATION_FAILED', errors)
  if ([...state.users.values()].some((user) => user.email === email))
    fail(409, 'EMAIL_ALREADY_REGISTERED')

  const user: MockUser = {
    id: `usr-mock-${++state.counter}`,
    name: fullName,
    email,
    roles: [],
    warehouseScopes: [],
    password: input.password,
    isActive: true,
    grants: [],
  }
  const { applied, pending } = splitGrants(state, actorId, user.id, [], input.roles)
  applyGrants(user, applied)
  state.users.set(user.id, user)
  if (pending.length === 0) return toAdminUser(user)
  const pendingRequestId = addRequest(state, actorId, user, pending, input.reason.trim())
  return { ...toAdminUser(user), pendingRequestId }
}

export function adminSetRoles(
  state: MockState,
  actorId: string,
  targetId: string,
  roles: MockGrant[],
  reason: string
): AdminUser | { pendingRequestId: string } {
  const errors: Record<string, string[]> = {}
  const roleProblems = grantProblems(roles)
  if (roleProblems) errors.roles = roleProblems
  const reasonProblems = validReason(reason)
  if (reasonProblems) errors.reason = reasonProblems
  if (Object.keys(errors).length > 0) fail(422, 'VALIDATION_FAILED', errors)
  if (actorId === targetId) fail(403, 'CANNOT_MODIFY_OWN_ACCESS')
  const user = state.users.get(targetId)
  if (!user) fail(404, 'USER_NOT_FOUND')
  const { applied, pending } = splitGrants(state, actorId, targetId, user.grants, roles)
  closePending(state, targetId)
  applyGrants(user, applied)
  revokeSessions(state, targetId)
  if (pending.length === 0) return toAdminUser(user)
  return { pendingRequestId: addRequest(state, actorId, user, pending, reason.trim()) }
}

function applyTemporaryPassword(state: MockState, user: MockUser, password: string): void {
  user.password = password
  user.mustChangePassword = true
  user.isActive = true
  revokeSessions(state, user.id)
}

export function adminSetPassword(
  state: MockState,
  actorId: string,
  targetId: string,
  input: { password: string; reason: string; reactivate: boolean }
): AdminUser | { pendingRequestId: string } {
  const errors: Record<string, string[]> = {}
  if (input.password.length < 10) errors.password = ['Password must be at least 10 characters']
  else if (input.password.length > 128)
    errors.password = ['Password must be at most 128 characters']
  const reasonProblems = validReason(input.reason)
  if (reasonProblems) errors.reason = reasonProblems
  if (Object.keys(errors).length > 0) fail(422, 'VALIDATION_FAILED', errors)
  if (actorId === targetId) fail(403, 'CANNOT_MODIFY_OWN_ACCESS')
  const user = state.users.get(targetId)
  if (!user) fail(404, 'USER_NOT_FOUND')
  if (!user.grants.some((grant) => grant.role !== 'CUSTOMER')) fail(409, 'NOT_STAFF_ACCOUNT')
  if (input.reactivate && user.isActive) fail(409, 'ACCOUNT_ALREADY_ACTIVE')
  if (!input.reactivate && !user.isActive) fail(409, 'ACCOUNT_INACTIVE')
  if (!user.grants.some((grant) => SENSITIVE_ROLES.has(grant.role))) {
    applyTemporaryPassword(state, user, input.password)
    return toAdminUser(user)
  }
  const hasApprover = [...state.users.values()].some(
    (candidate) =>
      candidate.isActive &&
      candidate.id !== actorId &&
      candidate.id !== targetId &&
      candidate.roles.some((role) => APPROVER_ROLES.has(role))
  )
  if (!hasApprover) fail(409, 'NO_APPROVER_AVAILABLE')
  const approvals = approvalsOf(state)
  if (approvals.requests.some((r) => r.targetUserId === targetId && r.status === 'PENDING'))
    fail(409, 'REQUEST_ALREADY_PENDING')
  const pendingRequestId = addRequest(
    state,
    actorId,
    user,
    [],
    input.reason.trim(),
    input.reactivate ? 'REACTIVATE' : 'PASSWORD_RESET'
  )
  approvals.passwords.set(pendingRequestId, input.password)
  return { pendingRequestId }
}

export function adminDeactivate(
  state: MockState,
  actorId: string,
  targetId: string,
  reason: string
): AdminUser {
  const reasonProblems = validReason(reason)
  if (reasonProblems) fail(422, 'VALIDATION_FAILED', { reason: reasonProblems })
  if (actorId === targetId) fail(403, 'CANNOT_MODIFY_OWN_ACCESS')
  const user = state.users.get(targetId)
  if (!user) fail(404, 'USER_NOT_FOUND')
  user.isActive = false
  revokeSessions(state, targetId)
  closePending(state, targetId)
  return toAdminUser(user)
}

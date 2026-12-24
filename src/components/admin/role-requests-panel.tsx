'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n, type MessageKey } from '@/i18n'
import { ApiError } from '@/services/api/api-error'
import { storefrontApi } from '@/services/api/clients'
import { StatusBadge } from './status-badge'
import { useRoleLabel } from './use-role-label'
import { adminFailureMessage, USERS_KEY, type AdminUser } from './user-forms'

export const ROLE_REQUESTS_KEY = 'admin-role-requests'

interface RoleRequest {
  requestId: string
  targetUserId: string
  action?: string
  targetName: string
  targetEmail: string
  grants: AdminUser['roles']
  reason: string
  makerUserId: string
  makerName: string
}

interface DecisionKeys {
  approve: MessageKey
  reject: MessageKey
  label?: MessageKey
}

const ROLE_DECISION: DecisionKeys = {
  approve: 'admin.roleRequests.approveRoles',
  reject: 'admin.roleRequests.rejectRoles',
}

const ACCOUNT_DECISIONS: Partial<Record<string, DecisionKeys>> = {
  PASSWORD_RESET: {
    approve: 'admin.roleRequests.approveReset',
    reject: 'admin.roleRequests.rejectReset',
    label: 'admin.roleRequests.passwordReset',
  },
  REACTIVATE: {
    approve: 'admin.roleRequests.approveReactivation',
    reject: 'admin.roleRequests.rejectReactivation',
    label: 'admin.roleRequests.reactivation',
  },
}

function blockedReason(request: RoleRequest, myId?: string): MessageKey | undefined {
  if (myId === request.makerUserId) return 'admin.roleRequests.ownRequest'
  if (myId === request.targetUserId) return 'admin.roleRequests.aboutYou'
  return undefined
}

function decisionFailureMessage(error: unknown): MessageKey {
  if (error instanceof ApiError && error.code === 'REQUEST_NOT_PENDING') {
    return 'admin.roleRequests.closed'
  }
  return adminFailureMessage(error)
}

export function RoleRequestsPanel() {
  const { t } = useI18n()
  const roleLabel = useRoleLabel()
  const { data: session } = useSession()
  const queryClient = useQueryClient()
  const myId = session?.user?.id

  const requests = useQuery<RoleRequest[]>({
    queryKey: [ROLE_REQUESTS_KEY],
    queryFn: async () => {
      const { data } = await storefrontApi.get<RoleRequest[]>('/admin/role-requests', {
        params: { status: 'PENDING' },
      })
      return data
    },
  })

  const decide = useMutation({
    mutationFn: ({ requestId, action }: { requestId: string; action: 'APPROVE' | 'REJECT' }) =>
      storefrontApi.post(
        `/admin/role-requests/${requestId}/decide`,
        { action, note: '' },
        { skipUnauthorizedHandler: true }
      ),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: [ROLE_REQUESTS_KEY] }),
        queryClient.invalidateQueries({ queryKey: [USERS_KEY] }),
      ]),
  })

  return (
    <section aria-label={t('admin.roleRequests.label')} className="mt-8 border-t border-rule-2 pt-4">
      <h2 className="text-xl">{t('admin.roleRequests.title')}</h2>
      <FormAlert message={decide.isError ? t(decisionFailureMessage(decide.error)) : undefined} />
      {requests.isError ? (
        <FormAlert message={t('admin.roleRequests.loadFailed')} />
      ) : !requests.data ? (
        <p role="status" className="mt-2 text-ink-2">
          {t('admin.roleRequests.loading')}
        </p>
      ) : requests.data.length === 0 ? (
        <p className="mt-2 text-ink-2">{t('admin.roleRequests.empty')}</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {requests.data.map((request) => {
            const blocked = blockedReason(request, myId)
            const disabled = Boolean(blocked) || decide.isPending
            const decision = ACCOUNT_DECISIONS[request.action ?? ''] ?? ROLE_DECISION
            return (
              <li key={request.requestId} className="border-b border-rule pb-3 text-sm">
                <p>
                  <span className="font-label text-ink">{request.targetName}</span>{' '}
                  <span className="break-all text-muted">{request.targetEmail}</span>
                </p>
                <ul className="text-ink">
                  {request.grants.map((grant) => (
                    <li key={`${grant.role}@${grant.warehouseId ?? ''}`}>
                      {grant.warehouseId
                        ? `${roleLabel(grant.role)} · ${grant.warehouseId}`
                        : roleLabel(grant.role)}
                    </li>
                  ))}
                </ul>
                {decision.label && (
                  <p className="mt-1">
                    <StatusBadge tone="warning">{t(decision.label)}</StatusBadge>
                  </p>
                )}
                <p className="text-ink-2">
                  {t('admin.roleRequests.requestedBy', {
                    name: request.makerName || request.makerUserId,
                    reason: request.reason,
                  })}
                </p>
                {blocked && <p className="text-muted">{t(blocked)}</p>}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-row"
                    disabled={disabled}
                    aria-label={t(decision.approve, { name: request.targetName })}
                    onClick={() =>
                      decide.mutate({ requestId: request.requestId, action: 'APPROVE' })
                    }
                  >
                    {t('admin.roleRequests.approve')}
                  </button>
                  <button
                    type="button"
                    className="btn-row text-error"
                    disabled={disabled}
                    aria-label={t(decision.reject, { name: request.targetName })}
                    onClick={() =>
                      decide.mutate({ requestId: request.requestId, action: 'REJECT' })
                    }
                  >
                    {t('admin.roleRequests.reject')}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

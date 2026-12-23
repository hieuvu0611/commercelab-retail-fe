'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { FormAlert } from '@/components/auth/form-alert'
import { roleLabel } from '@/configs/roles'
import { ApiError } from '@/services/api/api-error'
import { storefrontApi } from '@/services/api/clients'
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

const ACCOUNT_ACTIONS: Record<string, { label: string; noun: string }> = {
  PASSWORD_RESET: { label: 'Password reset', noun: 'password reset' },
  REACTIVATE: { label: 'Reactivation', noun: 'reactivation' },
}

function blockedReason(request: RoleRequest, myId?: string): string | undefined {
  if (myId === request.makerUserId) return 'You asked for this, so another person must decide.'
  if (myId === request.targetUserId)
    return 'This request is about you, so another person must decide.'
  return undefined
}

function decisionFailureMessage(error: unknown): string {
  if (error instanceof ApiError && error.code === 'REQUEST_NOT_PENDING') {
    return 'This request was already closed.'
  }
  return adminFailureMessage(error)
}

export function RoleRequestsPanel() {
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
    <section aria-label="Role requests" className="mt-8 border-t border-rule-2 pt-4">
      <h2 className="text-xl">Role requests waiting for approval</h2>
      <FormAlert message={decide.isError ? decisionFailureMessage(decide.error) : undefined} />
      {requests.isError ? (
        <FormAlert message="We could not load the role requests. Please reload the page." />
      ) : !requests.data ? (
        <p role="status" className="mt-2 text-ink-2">
          Loading role requests…
        </p>
      ) : requests.data.length === 0 ? (
        <p className="mt-2 text-ink-2">No role requests are waiting.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {requests.data.map((request) => {
            const blocked = blockedReason(request, myId)
            const disabled = Boolean(blocked) || decide.isPending
            const accountAction = ACCOUNT_ACTIONS[request.action ?? '']
            const subject = accountAction?.noun ?? 'roles'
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
                {accountAction && <p className="text-ink">{accountAction.label}</p>}
                <p className="text-ink-2">
                  Requested by {request.makerName || request.makerUserId}: {request.reason}
                </p>
                {blocked && <p className="text-muted">{blocked}</p>}
                <div className="flex gap-x-4">
                  <button
                    type="button"
                    className="font-label min-h-11 text-ink underline disabled:cursor-not-allowed disabled:text-muted"
                    disabled={disabled}
                    aria-label={`Approve ${subject} for ${request.targetName}`}
                    onClick={() =>
                      decide.mutate({ requestId: request.requestId, action: 'APPROVE' })
                    }
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="font-label min-h-11 text-error underline disabled:cursor-not-allowed disabled:text-muted"
                    disabled={disabled}
                    aria-label={`Reject ${subject} for ${request.targetName}`}
                    onClick={() =>
                      decide.mutate({ requestId: request.requestId, action: 'REJECT' })
                    }
                  >
                    Reject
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

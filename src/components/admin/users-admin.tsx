'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useState, type ReactNode } from 'react'
import { ACCESS_ADMIN_ROLE } from '@/configs/roles'
import { ApiError } from '@/services/api/api-error'
import { storefrontApi } from '@/services/api/clients'
import { FormAlert } from '@/components/auth/form-alert'
import { useI18n, type MessageKey } from '@/i18n'
import { PageHeader } from './page-header'
import { Pager } from './pager'
import {
  CreateStaffPanel,
  DeactivatePanel,
  EditRolesPanel,
  ResetMfaPanel,
  ResetPasswordPanel,
  USERS_KEY,
  type AdminUser,
} from './user-forms'
import { ROLE_REQUESTS_KEY, RoleRequestsPanel } from './role-requests-panel'
import { StatusBadge } from './status-badge'
import { useRoleLabel } from './use-role-label'

const PAGE_SIZE = 25
const APPROVER_ROLE = 'OPS_MGR'

interface PendedChange {
  pendingRequestId?: string
}

type Panel =
  | { kind: 'create' }
  | { kind: 'roles'; user: AdminUser }
  | { kind: 'deactivate'; user: AdminUser }
  | { kind: 'reset-mfa'; user: AdminUser }
  | { kind: 'password'; user: AdminUser }

interface UsersPage {
  items: AdminUser[]
  total: number
  pageCount: number
}

export function UsersAdmin() {
  const { t } = useI18n()
  const roleLabel = useRoleLabel()
  const { data: session, status } = useSession()
  const queryClient = useQueryClient()
  const [staffOnly, setStaffOnly] = useState(true)
  const [page, setPage] = useState(1)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [notice, setNotice] = useState<MessageKey>()

  const isAdmin = Boolean(session?.user?.roles.includes(ACCESS_ADMIN_ROLE))
  const myId = session?.user?.id

  const users = useQuery<UsersPage>({
    queryKey: [USERS_KEY, { staffOnly, page }],
    queryFn: async () => {
      const { data, metadata } = await storefrontApi.get<AdminUser[]>('/admin/users', {
        params: { staff: staffOnly, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE },
      })
      return {
        items: data,
        total: metadata?.total ?? data.length,
        pageCount: metadata?.pageCount ?? 1,
      }
    },
    enabled: status === 'authenticated' && isAdmin,
  })

  const refreshList = () => queryClient.invalidateQueries({ queryKey: [USERS_KEY] })

  const create = useMutation({
    mutationFn: (values: {
      email: string
      fullName: string
      password: string
      roles: unknown
      reason: string
    }) =>
      storefrontApi.post<PendedChange>('/admin/users', values, { skipUnauthorizedHandler: true }),
  })
  const setRoles = useMutation({
    mutationFn: ({ id, ...body }: { id: string; roles: unknown; reason: string }) =>
      storefrontApi.put<PendedChange>(`/admin/users/${id}/roles`, body, {
        skipUnauthorizedHandler: true,
      }),
  })
  const deactivate = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      storefrontApi.post(
        `/admin/users/${id}/deactivate`,
        { reason },
        { skipUnauthorizedHandler: true }
      ),
  })

  const resetMfa = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      storefrontApi.post(
        `/admin/users/${id}/mfa/reset`,
        { reason },
        { skipUnauthorizedHandler: true }
      ),
  })

  const resetPassword = useMutation({
    mutationFn: ({
      id,
      reactivate,
      ...body
    }: {
      id: string
      reactivate: boolean
      password: string
      reason: string
    }) =>
      storefrontApi.post<PendedChange>(
        `/admin/users/${id}/${reactivate ? 'reactivate' : 'password-reset'}`,
        body,
        { skipUnauthorizedHandler: true }
      ),
  })

  async function finish(message: MessageKey) {
    setPanel(null)
    setNotice(message)
    await Promise.all([
      refreshList(),
      queryClient.invalidateQueries({ queryKey: [ROLE_REQUESTS_KEY] }),
    ])
  }

  const header = (actions?: ReactNode) => (
    <PageHeader
      title={t('admin.users.title')}
      intro={t('admin.users.intro')}
      actions={actions}
    />
  )

  if (status === 'loading') {
    return (
      <div>
        {header()}
        <p role="status" className="mt-6 text-ink-2">
          {t('admin.common.loading')}
        </p>
      </div>
    )
  }

  if (!isAdmin && session?.user?.roles.includes(APPROVER_ROLE)) {
    return (
      <div>
        {header()}
        <RoleRequestsPanel />
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div>
        {header()}
        <div className="rounded-card mt-6 max-w-[40rem] border border-rule bg-paper-2 px-6 py-8">
          <p className="font-label text-lg text-ink">{t('admin.users.noPermissionTitle')}</p>
          <p className="mt-2 max-w-[52ch] text-ink-2">{t('admin.users.noPermissionBody')}</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      {header(
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setNotice(undefined)
            setPanel({ kind: 'create' })
          }}
        >
          {t('admin.users.add')}
        </button>
      )}
      <label className="mt-4 flex min-h-11 w-fit items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={!staffOnly}
          onChange={(event) => {
            setStaffOnly(!event.target.checked)
            setPage(1)
          }}
          className="size-4 accent-accent"
        />
        {t('admin.users.includeCustomers')}
      </label>

      {notice && (
        <p
          role="status"
          className="mt-4 max-w-[40rem] border-l-4 border-success bg-paper-2 px-4 py-3 text-sm text-ink"
        >
          {t(notice)}
        </p>
      )}

      {panel?.kind === 'create' && (
        <CreateStaffPanel
          title={t('admin.users.add')}
          submitLabel={t('admin.users.create')}
          busyLabel={t('admin.users.creating')}
          onCancel={() => setPanel(null)}
          onSubmit={async (values) => {
            const { data } = await create.mutateAsync(values)
            await finish(
              data?.pendingRequestId ? 'admin.users.createdPending' : 'admin.users.created'
            )
          }}
        />
      )}
      {panel?.kind === 'roles' && (
        <EditRolesPanel
          user={panel.user}
          onCancel={() => setPanel(null)}
          onSubmit={async (values) => {
            const { data } = await setRoles.mutateAsync({ id: panel.user.id, ...values })
            await finish(
              data?.pendingRequestId ? 'admin.users.pendingRole' : 'admin.users.rolesUpdated'
            )
          }}
        />
      )}
      {panel?.kind === 'deactivate' && (
        <DeactivatePanel
          user={panel.user}
          onCancel={() => setPanel(null)}
          onSubmit={async (values) => {
            await deactivate.mutateAsync({ id: panel.user.id, reason: values.reason })
            await finish('admin.users.deactivated')
          }}
        />
      )}

      {panel?.kind === 'reset-mfa' && (
        <ResetMfaPanel
          user={panel.user}
          onCancel={() => setPanel(null)}
          onSubmit={async (values) => {
            await resetMfa.mutateAsync({ id: panel.user.id, reason: values.reason })
            await finish('admin.users.mfaReset')
          }}
        />
      )}

      {panel?.kind === 'password' && (
        <ResetPasswordPanel
          key={panel.user.id}
          user={panel.user}
          reactivate={!panel.user.isActive}
          onCancel={() => setPanel(null)}
          onSubmit={async (values) => {
            const reactivate = !panel.user.isActive
            const { data } = await resetPassword.mutateAsync({
              id: panel.user.id,
              reactivate,
              ...values,
            })
            if (data?.pendingRequestId)
              return finish(
                reactivate ? 'admin.users.pendingReactivation' : 'admin.users.pendingReset'
              )
            await finish(reactivate ? 'admin.users.reactivated' : 'admin.users.passwordReset')
          }}
        />
      )}

      <RoleRequestsPanel />

      <div className="relative mt-8 overflow-x-auto">
        {users.isError ? (
          <FormAlert
            message={t(
              users.error instanceof ApiError && users.error.status === 403
                ? 'admin.users.forbidden'
                : 'admin.users.loadFailed'
            )}
          />
        ) : !users.data ? (
          <p role="status" className="text-ink-2">
            {t('admin.users.loading')}
          </p>
        ) : (
          <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
            <caption className="sr-only">{t(staffOnly ? 'admin.users.captionStaff' : 'admin.users.captionAll')}</caption>
            <thead>
              <tr className="border-b border-rule-2 text-ink">
                <th scope="col" className="font-label py-3 pr-4">
                  {t('admin.users.name')}
                </th>
                <th scope="col" className="font-label py-3 pr-4">
                  {t('admin.users.roles')}
                </th>
                <th scope="col" className="font-label py-3 pr-4">
                  {t('admin.users.status')}
                </th>
                <th scope="col" className="font-label py-3">
                  <span className="sr-only">{t('admin.users.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {users.data.items.map((user) => {
                const isMe = user.id === myId
                return (
                  <tr key={user.id} className="border-b border-rule align-top">
                    <th scope="row" className="py-3 pr-4 font-normal">
                      <span className="font-label block text-ink">{user.fullName}</span>
                      <span className="text-muted">{user.email}</span>
                    </th>
                    <td className="py-3 pr-4">
                      <ul className="flex flex-col gap-1">
                        {user.roles.map((grant) => (
                          <li key={`${grant.role}@${grant.warehouseId ?? ''}`}>
                            {grant.warehouseId
                              ? `${roleLabel(grant.role)} · ${grant.warehouseId}`
                              : roleLabel(grant.role)}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge tone={user.isActive ? 'success' : 'neutral'}>
                        {t(user.isActive ? 'admin.users.active' : 'admin.users.inactive')}
                      </StatusBadge>
                    </td>
                    <td className="py-3">
                      {isMe ? (
                        <span className="text-muted">{t('admin.users.ownAccess')}</span>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="btn-row"
                            onClick={() => {
                              setNotice(undefined)
                              setPanel({ kind: 'roles', user })
                            }}
                            aria-label={t('admin.users.changeRolesFor', { name: user.fullName })}
                          >
                            {t('admin.users.changeRoles')}
                          </button>
                          {user.roles.some((grant) => grant.role !== 'CUSTOMER') && (
                            <button
                              type="button"
                              className="btn-row"
                              onClick={() => {
                                setNotice(undefined)
                                setPanel({ kind: 'reset-mfa', user })
                              }}
                              aria-label={t('admin.users.resetMfaFor', { name: user.fullName })}
                            >
                              {t('admin.users.resetMfa')}
                            </button>
                          )}
                          {user.roles.some((grant) => grant.role !== 'CUSTOMER') && (
                            <button
                              type="button"
                              className="btn-row"
                              onClick={() => {
                                setNotice(undefined)
                                setPanel({ kind: 'password', user })
                              }}
                              aria-label={t(
                                user.isActive
                                  ? 'admin.users.resetPasswordFor'
                                  : 'admin.users.reactivateName',
                                { name: user.fullName }
                              )}
                            >
                              {t(
                                user.isActive
                                  ? 'admin.users.resetPassword'
                                  : 'admin.users.reactivate'
                              )}
                            </button>
                          )}
                          {user.isActive && (
                            <button
                              type="button"
                              className="btn-row text-error"
                              onClick={() => {
                                setNotice(undefined)
                                setPanel({ kind: 'deactivate', user })
                              }}
                              aria-label={t('admin.users.deactivateName', { name: user.fullName })}
                            >
                              {t('admin.users.deactivate')}
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <Pager page={page} pageCount={users.data?.pageCount ?? 1} onPageChange={setPage} />
    </div>
  )
}

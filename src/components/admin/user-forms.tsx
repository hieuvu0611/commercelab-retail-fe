'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm, type Path } from 'react-hook-form'
import { FormAlert } from '@/components/auth/form-alert'
import { TextField } from '@/components/forms/text-field'
import { DEFAULT_LOCALE, translate, useI18n, type MessageKey } from '@/i18n'
import { ApiError } from '@/services/api/api-error'
import {
  CreateStaffFormSchema,
  DeactivateFormSchema,
  ResetPasswordFormSchema,
  RolesFormSchema,
  type CreateStaffFormInput,
  type CreateStaffFormOutput,
  type DeactivateFormInput,
  type ResetPasswordFormInput,
  type RolesFormInput,
} from '@/validations/admin'
import { RolePicker, type GrantValue } from './role-picker'

export interface AdminUser {
  id: string
  email: string
  fullName: string
  phone?: string
  isActive: boolean
  roles: GrantValue[]
}

export const USERS_KEY = 'admin-users'

const VALIDATION_MESSAGES: Record<string, MessageKey> = Object.fromEntries(
  (
    [
      'admin.userForm.emailExists',
      'admin.userForm.invalid.reasonMin',
      'admin.userForm.invalid.reasonMax',
      'admin.userForm.invalid.roleRequired',
      'admin.userForm.invalid.roleUnknown',
      'admin.userForm.invalid.nameRequired',
      'admin.userForm.invalid.nameMax',
      'admin.userForm.invalid.emailRequired',
      'admin.userForm.invalid.emailFormat',
      'admin.userForm.invalid.initialPasswordMin',
      'admin.userForm.invalid.initialPasswordMax',
      'admin.userForm.invalid.temporaryPasswordMin',
      'admin.userForm.invalid.temporaryPasswordMax',
    ] satisfies MessageKey[]
  ).map((key) => [translate(DEFAULT_LOCALE, key), key])
)

function useValidationMessage(): (message: string | undefined) => string | undefined {
  const { t } = useI18n()
  return (message) =>
    message && VALIDATION_MESSAGES[message] ? t(VALIDATION_MESSAGES[message]) : message
}

/** Plain-words message for a failed administration call. */
export function adminFailureMessage(error: unknown): MessageKey {
  if (error instanceof ApiError) {
    if (error.code === 'CANNOT_MODIFY_OWN_ACCESS')
      return 'admin.userError.ownAccess'
    if (error.code === 'NO_APPROVER_AVAILABLE')
      return 'admin.userError.noApprover'
    if (error.code === 'ACCOUNT_INACTIVE')
      return 'admin.userError.inactive'
    if (error.code === 'ACCOUNT_ALREADY_ACTIVE') return 'admin.userError.alreadyActive'
    if (error.code === 'NOT_STAFF_ACCOUNT') return 'admin.userError.notStaff'
    if (error.status === 403) return 'admin.userError.forbidden'
    if (error.status === 404) return 'admin.userError.notFound'
    if (error.status === 429) return 'admin.userError.tooMany'
    if (error.status === 503 || error.kind === 'network' || error.kind === 'timeout') {
      return 'admin.userError.unavailable'
    }
  }
  return 'admin.userError.generic'
}

interface PanelProps<T> {
  title: string
  submitLabel: string
  busyLabel: string
  onSubmit: (values: T) => Promise<void>
  onCancel: () => void
}

function Panel({
  title,
  children,
  onCancel,
}: {
  title: string
  children: React.ReactNode
  onCancel: () => void
}) {
  const { t } = useI18n()
  return (
    <section
      aria-label={title}
      className="mt-8 max-w-[34rem] border-t border-rule bg-paper-2 px-6 py-6"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-xl">{title}</h2>
        <button
          type="button"
          onClick={onCancel}
          className="font-label min-h-11 text-sm text-ink-2 hover:text-ink"
        >
          {t('admin.panel.cancel')}
        </button>
      </div>
      {children}
    </section>
  )
}

// Applies server field errors to the matching form fields; returns true when at least one was placed.
function placeServerErrors<T extends Record<string, unknown>>(
  error: unknown,
  fields: ReadonlyArray<Path<T>>,
  setError: (name: Path<T>, error: { message: string }) => void
): boolean {
  if (!(error instanceof ApiError)) return false
  let placed = false
  for (const field of fields) {
    const message = error.fieldErrors[field as string]?.[0]
    if (message) {
      setError(field, { message })
      placed = true
    }
  }
  return placed
}

export function CreateStaffPanel({
  title,
  submitLabel,
  busyLabel,
  onSubmit,
  onCancel,
}: PanelProps<CreateStaffFormOutput>) {
  const { t } = useI18n()
  const describe = useValidationMessage()
  const [formError, setFormError] = useState<MessageKey>()
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateStaffFormInput, unknown, CreateStaffFormOutput>({
    resolver: zodResolver(CreateStaffFormSchema),
    defaultValues: { fullName: '', email: '', password: '', roles: [], reason: '' },
  })

  async function submit(values: CreateStaffFormOutput) {
    setFormError(undefined)
    try {
      await onSubmit(values)
    } catch (error) {
      if (error instanceof ApiError && error.code === 'EMAIL_ALREADY_REGISTERED') {
        setError('email', {
          message: translate(DEFAULT_LOCALE, 'admin.userForm.emailExists'),
        })
        return
      }
      if (
        placeServerErrors<CreateStaffFormInput>(
          error,
          ['fullName', 'email', 'password', 'roles', 'reason'],
          setError
        )
      )
        return
      setFormError(adminFailureMessage(error))
    }
  }

  return (
    <Panel title={title} onCancel={onCancel}>
      <form
        noValidate
        onSubmit={handleSubmit(submit)}
        className="mt-4 flex flex-col gap-5"
        aria-busy={isSubmitting}
      >
        <FormAlert message={formError && t(formError)} />
        <TextField
          label={t('admin.userForm.fullName')}
          autoComplete="off"
          error={describe(errors.fullName?.message)}
          {...register('fullName')}
        />
        <TextField
          label={t('admin.userForm.email')}
          type="email"
          autoComplete="off"
          error={describe(errors.email?.message)}
          {...register('email')}
        />
        <TextField
          label={t('admin.userForm.initialPassword')}
          type="password"
          autoComplete="new-password"
          hint={t('admin.userForm.initialPasswordHint')}
          error={describe(errors.password?.message)}
          {...register('password')}
        />
        <Controller
          control={control}
          name="roles"
          render={({ field }) => (
            <RolePicker
              value={field.value as GrantValue[]}
              onChange={field.onChange}
              error={describe(errors.roles?.message)}
            />
          )}
        />
        <TextField
          label={t('admin.userForm.reason')}
          hint={t('admin.userForm.reasonHint')}
          error={describe(errors.reason?.message)}
          {...register('reason')}
        />
        <button type="submit" disabled={isSubmitting} className="btn btn-primary self-start">
          {isSubmitting ? busyLabel : submitLabel}
        </button>
      </form>
    </Panel>
  )
}

export function EditRolesPanel({
  user,
  onSubmit,
  onCancel,
}: {
  user: AdminUser
  onSubmit: (values: RolesFormInput) => Promise<void>
  onCancel: () => void
}) {
  const { t } = useI18n()
  const describe = useValidationMessage()
  const [formError, setFormError] = useState<MessageKey>()
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RolesFormInput>({
    resolver: zodResolver(RolesFormSchema),
    defaultValues: { roles: user.roles, reason: '' },
  })

  async function submit(values: RolesFormInput) {
    setFormError(undefined)
    try {
      await onSubmit(values)
    } catch (error) {
      if (placeServerErrors<RolesFormInput>(error, ['roles', 'reason'], setError)) return
      setFormError(adminFailureMessage(error))
    }
  }

  return (
    <Panel title={t('admin.users.changeRolesFor', { name: user.fullName })} onCancel={onCancel}>
      <p className="mt-2 text-sm text-ink-2">
        {t('admin.userForm.rolesEffect', { email: user.email })}
      </p>
      <form
        noValidate
        onSubmit={handleSubmit(submit)}
        className="mt-4 flex flex-col gap-5"
        aria-busy={isSubmitting}
      >
        <FormAlert message={formError && t(formError)} />
        <Controller
          control={control}
          name="roles"
          render={({ field }) => (
            <RolePicker
              value={field.value as GrantValue[]}
              onChange={field.onChange}
              error={describe(errors.roles?.message)}
            />
          )}
        />
        <TextField
          label={t('admin.userForm.reason')}
          hint={t('admin.userForm.reasonHint')}
          error={describe(errors.reason?.message)}
          {...register('reason')}
        />
        <button type="submit" disabled={isSubmitting} className="btn btn-primary self-start">
          {t(isSubmitting ? 'admin.userForm.saving' : 'admin.userForm.saveRoles')}
        </button>
      </form>
    </Panel>
  )
}

export function DeactivatePanel({
  user,
  onSubmit,
  onCancel,
}: {
  user: AdminUser
  onSubmit: (values: DeactivateFormInput) => Promise<void>
  onCancel: () => void
}) {
  const { t } = useI18n()
  const describe = useValidationMessage()
  const [formError, setFormError] = useState<MessageKey>()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DeactivateFormInput>({
    resolver: zodResolver(DeactivateFormSchema),
    defaultValues: { reason: '' },
  })

  async function submit(values: DeactivateFormInput) {
    setFormError(undefined)
    try {
      await onSubmit(values)
    } catch (error) {
      if (placeServerErrors<DeactivateFormInput>(error, ['reason'], setError)) return
      setFormError(adminFailureMessage(error))
    }
  }

  return (
    <Panel title={t('admin.users.deactivateName', { name: user.fullName })} onCancel={onCancel}>
      <p className="mt-2 text-sm text-ink-2">
        {t('admin.userForm.deactivateEffect', { email: user.email })}
      </p>
      <form
        noValidate
        onSubmit={handleSubmit(submit)}
        className="mt-4 flex flex-col gap-5"
        aria-busy={isSubmitting}
      >
        <FormAlert message={formError && t(formError)} />
        <TextField label={t('admin.userForm.reason')} error={describe(errors.reason?.message)} {...register('reason')} />
        <button type="submit" disabled={isSubmitting} className="btn btn-primary self-start">
          {t(isSubmitting ? 'admin.userForm.deactivating' : 'admin.userForm.deactivateAccount')}
        </button>
      </form>
    </Panel>
  )
}

export function ResetMfaPanel({
  user,
  onSubmit,
  onCancel,
}: {
  user: AdminUser
  onSubmit: (values: DeactivateFormInput) => Promise<void>
  onCancel: () => void
}) {
  const { t } = useI18n()
  const describe = useValidationMessage()
  const [formError, setFormError] = useState<MessageKey>()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DeactivateFormInput>({
    resolver: zodResolver(DeactivateFormSchema),
    defaultValues: { reason: '' },
  })

  async function submit(values: DeactivateFormInput) {
    setFormError(undefined)
    try {
      await onSubmit(values)
    } catch (error) {
      if (placeServerErrors<DeactivateFormInput>(error, ['reason'], setError)) return
      setFormError(adminFailureMessage(error))
    }
  }

  return (
    <Panel title={t('admin.users.resetMfaFor', { name: user.fullName })} onCancel={onCancel}>
      <p className="mt-2 text-sm text-ink-2">
        {t('admin.userForm.mfaEffect', { email: user.email })}
      </p>
      <form
        noValidate
        onSubmit={handleSubmit(submit)}
        className="mt-4 flex flex-col gap-5"
        aria-busy={isSubmitting}
      >
        <FormAlert message={formError && t(formError)} />
        <TextField label={t('admin.userForm.reason')} error={describe(errors.reason?.message)} {...register('reason')} />
        <button type="submit" disabled={isSubmitting} className="btn btn-primary self-start">
          {t(isSubmitting ? 'admin.userForm.resetting' : 'admin.users.resetMfa')}
        </button>
      </form>
    </Panel>
  )
}

export function ResetPasswordPanel({
  user,
  reactivate,
  onSubmit,
  onCancel,
}: {
  user: AdminUser
  reactivate: boolean
  onSubmit: (values: ResetPasswordFormInput) => Promise<void>
  onCancel: () => void
}) {
  const { t } = useI18n()
  const describe = useValidationMessage()
  const [formError, setFormError] = useState<MessageKey>()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(ResetPasswordFormSchema),
    defaultValues: { password: '', reason: '' },
  })
  const action = reactivate ? 'admin.users.reactivate' : 'admin.users.resetPassword'

  async function submit(values: ResetPasswordFormInput) {
    setFormError(undefined)
    try {
      await onSubmit(values)
    } catch (error) {
      if (placeServerErrors<ResetPasswordFormInput>(error, ['password', 'reason'], setError)) return
      setFormError(adminFailureMessage(error))
    }
  }

  return (
    <Panel
      title={t(reactivate ? 'admin.users.reactivateName' : 'admin.users.resetPasswordFor', {
        name: user.fullName,
      })}
      onCancel={onCancel}
    >
      <p className="mt-2 text-sm text-ink-2">
        {t('admin.userForm.passwordEffect', { email: user.email })}
      </p>
      <form
        noValidate
        onSubmit={handleSubmit(submit)}
        className="mt-4 flex flex-col gap-5"
        aria-busy={isSubmitting}
      >
        <FormAlert message={formError && t(formError)} />
        <TextField
          label={t('admin.userForm.temporaryPassword')}
          type="password"
          autoComplete="new-password"
          error={describe(errors.password?.message)}
          {...register('password')}
        />
        <TextField label={t('admin.userForm.reason')} error={describe(errors.reason?.message)} {...register('reason')} />
        <button type="submit" disabled={isSubmitting} className="btn btn-primary self-start">
          {t(isSubmitting ? 'admin.userForm.saving' : action)}
        </button>
      </form>
    </Panel>
  )
}

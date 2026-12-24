'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { getSession, signOut, useSession } from 'next-auth/react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { isStaff } from '@/auth/guard'
import { FormAlert } from '@/components/auth/form-alert'
import { TextField } from '@/components/forms/text-field'
import { useI18n, type MessageKey } from '@/i18n'
import {
  DeleteAccountFormSchema,
  type DeleteAccountFormInput,
  type DeleteAccountFormOutput,
} from '@/validations/account'
import { fieldMessage } from '@/components/commons/field-message'

interface ServerAnswer {
  code?: string
  fieldErrors?: Record<string, string[]>
}

const MESSAGE_KEYS: Record<string, MessageKey> = {
  STAFF_ACCOUNT_CANNOT_SELF_DELETE: 'my.delete.staffServer',
  TOO_MANY_ATTEMPTS: 'my.password.tooMany',
  SESSION_EXPIRED: 'my.password.sessionExpired',
  SERVICE_UNAVAILABLE: 'my.delete.unavailable',
}
const FALLBACK_KEY: MessageKey = 'my.delete.fallback'

export function DeleteAccountForm() {
  const { data: session } = useSession()
  const { t } = useI18n()
  const [formError, setFormError] = useState<MessageKey>()
  const [deleted, setDeleted] = useState(false)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DeleteAccountFormInput, unknown, DeleteAccountFormOutput>({
    resolver: zodResolver(DeleteAccountFormSchema),
    defaultValues: { currentPassword: '', confirmation: '' },
  })

  if (isStaff(session?.user)) {
    return (
      <section aria-labelledby="delete-account-heading" className="max-w-[28rem]">
        <h2 id="delete-account-heading" className="text-xl text-ink">
          {t('my.delete.title')}
        </h2>
        <p
          role="status"
          className="mt-4 border-l-4 border-ink bg-paper-2 px-4 py-3 text-sm text-ink"
        >
          {t('my.delete.staffNotice')}
        </p>
      </section>
    )
  }

  async function onSubmit(values: DeleteAccountFormOutput) {
    if (deleted) return
    setFormError(undefined)

    // Reading the session first lets the app renew an access token that is about to expire.
    await getSession()
    const response = await fetch('/api/account/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentPassword: values.currentPassword,
        confirmation: values.confirmation,
      }),
    }).catch(() => undefined)
    const answer: ServerAnswer = (await response?.json().catch(() => undefined)) ?? {}

    if (!response?.ok) {
      if (answer.code === 'INVALID_CURRENT_PASSWORD') {
        setError('currentPassword', { message: t('my.password.wrongCurrent') })
      } else if (answer.fieldErrors?.confirmation?.[0]) {
        setError('confirmation', { message: answer.fieldErrors.confirmation[0] })
      } else if (answer.fieldErrors?.currentPassword?.[0]) {
        setError('currentPassword', { message: answer.fieldErrors.currentPassword[0] })
      } else {
        setFormError(
          MESSAGE_KEYS[answer.code ?? ''] ??
            (response ? FALLBACK_KEY : MESSAGE_KEYS.SERVICE_UNAVAILABLE)
        )
      }
      return
    }

    try {
      await signOut({ callbackUrl: '/login?deleted=1' })
    } catch {
      setDeleted(true)
    }
  }

  return (
    <section aria-labelledby="delete-account-heading" className="max-w-[28rem]">
      <h2 id="delete-account-heading" className="text-xl text-ink">
        {t('my.delete.title')}
      </h2>
      <div className="mt-4 border-l-4 border-ink bg-paper-2 px-4 py-3 text-sm text-ink-2">
        <p className="font-label text-ink">{t('my.delete.permanent')}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            {t('my.delete.anonymized')}
          </li>
          <li>
            {t('my.delete.retained')}
          </li>
          <li>{t('my.delete.signedOut')}</li>
        </ul>
      </div>
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="mt-5 flex flex-col gap-5"
        aria-busy={isSubmitting}
      >
        <FormAlert message={formError && t(formError)} />
        {deleted && (
          <p
            role="status"
            className="border-l-4 border-ink bg-paper-2 px-4 py-3 text-sm text-ink"
          >
            {t('my.delete.stillSignedIn')}
          </p>
        )}
        <TextField
          label={t('my.password.current')}
          type="password"
          autoComplete="current-password"
          error={fieldMessage(t, errors.currentPassword, { too_small: 'my.validation.currentPassword' })}
          {...register('currentPassword')}
        />
        <TextField
          label={t('my.delete.confirmLabel')}
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          error={fieldMessage(t, errors.confirmation, { custom: 'my.validation.confirmDelete' })}
          {...register('confirmation')}
        />
        <button
          type="submit"
          disabled={isSubmitting || deleted}
          className="btn btn-primary self-start bg-error text-white"
        >
          {isSubmitting ? t('my.delete.deleting') : t('my.delete.title')}
        </button>
      </form>
    </section>
  )
}

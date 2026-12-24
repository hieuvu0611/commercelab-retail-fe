'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { getSession, signIn, useSession } from 'next-auth/react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormAlert } from '@/components/auth/form-alert'
import { TextField } from '@/components/forms/text-field'
import { useI18n, type MessageKey } from '@/i18n'
import { ChangePasswordFormSchema, type ChangePasswordFormInput } from '@/validations/account'
import { fieldMessage } from '@/components/commons/field-message'

interface ServerAnswer {
  code?: string
  fieldErrors?: Record<string, string[]>
}

const MESSAGE_KEYS: Record<string, MessageKey> = {
  TOO_MANY_ATTEMPTS: 'my.password.tooMany',
  SESSION_EXPIRED: 'my.password.sessionExpired',
  SERVICE_UNAVAILABLE: 'my.password.unavailable',
}
const FALLBACK_KEY: MessageKey = 'my.password.fallback'

export function ChangePasswordForm() {
  const { data: session } = useSession()
  const { t } = useI18n()
  const [formError, setFormError] = useState<MessageKey>()
  const [done, setDone] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormInput>({
    resolver: zodResolver(ChangePasswordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  async function onSubmit(values: ChangePasswordFormInput) {
    setFormError(undefined)
    setDone(false)

    // Reading the session first lets the app renew an access token that is about to expire.
    await getSession()
    const response = await fetch('/api/account/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    }).catch(() => undefined)
    const answer: ServerAnswer = (await response?.json().catch(() => undefined)) ?? {}

    if (!response?.ok) {
      if (answer.code === 'INVALID_CURRENT_PASSWORD') {
        setError('currentPassword', { message: t('my.password.wrongCurrent') })
      } else if (answer.fieldErrors?.newPassword?.[0]) {
        setError('newPassword', { message: answer.fieldErrors.newPassword[0] })
      } else {
        setFormError(
          MESSAGE_KEYS[answer.code ?? ''] ??
            (response ? FALLBACK_KEY : MESSAGE_KEYS.SERVICE_UNAVAILABLE)
        )
      }
      return
    }

    // The server signed every session out, including this one. Sign in again with the new password so this
    // device gets a fresh session (the refresh token never passes through the page).
    const email = session?.user?.email
    const result = email
      ? await signIn('credentials', { redirect: false, email, password: values.newPassword })
      : undefined
    reset()
    if (!result || result.error || !result.ok) {
      setFormError('my.password.signInAgain')
      return
    }
    setDone(true)
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="mt-8 flex max-w-[28rem] flex-col gap-5"
      aria-busy={isSubmitting}
    >
      <p className="text-ink-2">{t('my.password.intro')}</p>
      <FormAlert message={formError && t(formError)} />
      {done && (
        <p
          role="status"
          className="border-l-4 border-success bg-paper-2 px-4 py-3 text-sm text-ink"
        >
          {t('my.password.done')}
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
        label={t('my.password.new')}
        type="password"
        autoComplete="new-password"
        hint={t('my.password.hint')}
        error={fieldMessage(t, errors.newPassword, { too_small: 'my.validation.passwordMin', too_big: 'my.validation.passwordMax', custom: 'my.validation.passwordSame' })}
        {...register('newPassword')}
      />
      <TextField
        label={t('my.password.repeat')}
        type="password"
        autoComplete="new-password"
        error={fieldMessage(t, errors.confirmPassword, { too_small: 'my.validation.repeatNew', custom: 'my.validation.passwordMismatch' })}
        {...register('confirmPassword')}
      />
      <button type="submit" disabled={isSubmitting} className="btn btn-primary self-start">
        {isSubmitting ? t('my.password.changing') : t('my.password.change')}
      </button>
    </form>
  )
}

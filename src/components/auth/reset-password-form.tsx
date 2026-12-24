'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { TextField } from '@/components/forms/text-field'
import { STOREFRONT_ROUTES } from '@/configs/navigation'
import { useI18n, type MessageKey } from '@/i18n'
import { fieldMessage } from '@/components/commons/field-message'
import { ResetPasswordFormSchema, type ResetPasswordFormInput } from '@/validations/auth'
import { FormAlert } from './form-alert'

const MESSAGE_KEYS: Record<string, MessageKey> = {
  TOO_MANY_ATTEMPTS: 'auth.error.tooManyRecoveryAttempts',
}

interface ServerAnswer {
  code?: string
  fieldErrors?: Record<string, string[]>
}

export function ResetPasswordForm() {
  const { t } = useI18n()
  const [token, setToken] = useState<string>()
  const [linkRefused, setLinkRefused] = useState(false)
  const [isRead, setIsRead] = useState(false)
  const [formError, setFormError] = useState<string>()
  const [changed, setChanged] = useState(false)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(ResetPasswordFormSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  })

  useEffect(() => {
    const fromAddress = new URLSearchParams(window.location.hash.slice(1)).get('token')
    if (fromAddress) {
      setToken(fromAddress)
      window.history.replaceState(window.history.state, '', window.location.pathname)
    }
    setIsRead(true)
  }, [])

  async function onSubmit(values: ResetPasswordFormInput) {
    setFormError(undefined)
    const response = await fetch('/api/account/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword: values.newPassword }),
    }).catch(() => undefined)
    if (response?.ok) {
      setChanged(true)
      return
    }
    const answer: ServerAnswer = (await response?.json().catch(() => undefined)) ?? {}
    if (answer.code === 'RESET_LINK_INVALID') {
      setLinkRefused(true)
      return
    }
    const serverMessage = answer.fieldErrors?.newPassword?.[0]
    if (serverMessage) {
      setError('newPassword', { message: serverMessage })
      return
    }
    setFormError(t(MESSAGE_KEYS[answer.code ?? ''] ?? 'auth.error.recoveryFailed'))
  }

  if (!isRead) return null
  const unusable = linkRefused || !token

  return (
    <section className="max-w-[28rem] border-t border-rule pt-6">
      <h1 className="text-3xl">{t('auth.chooseNewPassword')}</h1>
      {changed && (
        <p role="status" className="mt-6">
          {t('auth.passwordChanged')}
        </p>
      )}
      {!changed && unusable && (
        <div className="mt-6 flex flex-col gap-4">
          <FormAlert message={t('auth.error.resetLinkInvalid')} />
          <Link href={STOREFRONT_ROUTES.forgotPassword}>{t('auth.requestNewLink')}</Link>
        </div>
      )}
      {!changed && !unusable && (
        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="mt-6 flex flex-col gap-5"
          aria-busy={isSubmitting}
        >
          <FormAlert message={formError} />
          <TextField
            label={t('auth.newPasswordLabel')}
            type="password"
            autoComplete="new-password"
            hint={t('auth.passwordHint')}
            error={fieldMessage(t, errors.newPassword, { too_small: 'auth.validation.passwordMin', too_big: 'auth.validation.passwordMax' })}
            {...register('newPassword')}
          />
          <TextField
            label={t('auth.repeatPassword')}
            type="password"
            autoComplete="new-password"
            error={fieldMessage(t, errors.confirmPassword, { too_small: 'auth.validation.repeat', custom: 'auth.validation.resetMismatch' })}
            {...register('confirmPassword')}
          />
          <button type="submit" disabled={isSubmitting} className="btn btn-primary self-start">
            {isSubmitting ? t('auth.changingPassword') : t('auth.changePasswordButton')}
          </button>
        </form>
      )}
      <p className="mt-6 text-sm text-ink-2">
        <Link href={STOREFRONT_ROUTES.login}>{t('auth.backToSignIn')}</Link>
      </p>
    </section>
  )
}

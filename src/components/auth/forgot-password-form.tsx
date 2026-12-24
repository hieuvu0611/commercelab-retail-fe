'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { TextField } from '@/components/forms/text-field'
import { STOREFRONT_ROUTES } from '@/configs/navigation'
import { useI18n, type MessageKey } from '@/i18n'
import { fieldMessage } from '@/components/commons/field-message'
import { ForgotPasswordFormSchema, type ForgotPasswordFormInput } from '@/validations/auth'
import { FormAlert } from './form-alert'

const MESSAGE_KEYS: Record<string, MessageKey> = {
  TOO_MANY_ATTEMPTS: 'auth.error.tooManyRecoveryAttempts',
  PASSWORD_RECOVERY_UNAVAILABLE: 'auth.error.recoveryUnavailable',
}

export function ForgotPasswordForm() {
  const { t } = useI18n()
  const [formError, setFormError] = useState<string>()
  const [sent, setSent] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormInput>({
    resolver: zodResolver(ForgotPasswordFormSchema),
    defaultValues: { email: '' },
  })

  async function onSubmit(values: ForgotPasswordFormInput) {
    setFormError(undefined)
    const response = await fetch('/api/account/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: values.email }),
    }).catch(() => undefined)
    if (response?.ok) {
      setSent(true)
      return
    }
    const answer: { code?: string } = (await response?.json().catch(() => undefined)) ?? {}
    setFormError(t(MESSAGE_KEYS[answer.code ?? ''] ?? 'auth.error.recoveryFailed'))
  }

  return (
    <section className="max-w-[28rem] border-t border-rule pt-6">
      <h1 className="text-3xl">{t('auth.forgotPasswordHeading')}</h1>
      {sent ? (
        <p role="status" className="mt-6">
          {t('auth.resetLinkSent')}
        </p>
      ) : (
        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="mt-6 flex flex-col gap-5"
          aria-busy={isSubmitting}
        >
          <FormAlert message={formError} />
          <TextField
            label={t('auth.email')}
            type="email"
            autoComplete="email"
            inputMode="email"
            error={fieldMessage(t, errors.email, { too_small: 'auth.validation.enterEmail', invalid_format: 'auth.validation.email' })}
            {...register('email')}
          />
          <button type="submit" disabled={isSubmitting} className="btn btn-primary self-start">
            {isSubmitting ? t('auth.sendingResetLink') : t('auth.sendResetLink')}
          </button>
        </form>
      )}
      <p className="mt-6 text-sm text-ink-2">
        <Link href={STOREFRONT_ROUTES.login}>{t('auth.backToSignIn')}</Link>
      </p>
    </section>
  )
}

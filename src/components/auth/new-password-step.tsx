'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { TextField } from '@/components/forms/text-field'
import { useI18n } from '@/i18n'
import { ApiError } from '@/services/api/api-error'
import { storefrontApi } from '@/services/api/clients'
import { FormAlert } from './form-alert'

const MIN_PASSWORD_LENGTH = 10

interface NewPasswordStepProps {
  token: string
  onDone: () => void
  onExpired: () => void
  onRestart: () => void
}

interface NewPasswordInput {
  newPassword: string
  repeatPassword: string
}

export function NewPasswordStep({ token, onDone, onExpired, onRestart }: NewPasswordStepProps) {
  const { t } = useI18n()
  const [formError, setFormError] = useState<string>()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordInput>({ defaultValues: { newPassword: '', repeatPassword: '' } })

  async function onSubmit({ newPassword }: NewPasswordInput) {
    setFormError(undefined)
    try {
      await storefrontApi.post(
        '/auth/password/initial',
        { challengeToken: token, newPassword },
        { skipUnauthorizedHandler: true }
      )
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return onExpired()
      const fieldError = error instanceof ApiError ? error.fieldErrors.newPassword?.[0] : undefined
      if (fieldError) return setError('newPassword', { message: fieldError })
      return setFormError(t('newPassword.failed'))
    }
    onDone()
  }

  return (
    <section className="max-w-[28rem] border-t-4 border-ink pt-6">
      <h1 className="text-3xl">{t('newPassword.heading')}</h1>
      <p className="mt-2 text-ink-2">{t('newPassword.prompt')}</p>
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="mt-6 flex flex-col gap-5"
        aria-busy={isSubmitting}
      >
        <FormAlert message={formError} />
        <TextField
          autoFocus
          label={t('newPassword.field')}
          type="password"
          autoComplete="new-password"
          error={errors.newPassword?.message}
          {...register('newPassword', {
            validate: (value) =>
              value.length >= MIN_PASSWORD_LENGTH || t('newPassword.tooShort'),
          })}
        />
        <TextField
          label={t('newPassword.repeat')}
          type="password"
          autoComplete="new-password"
          error={errors.repeatPassword?.message}
          {...register('repeatPassword', {
            validate: (value, values) => value === values.newPassword || t('newPassword.mismatch'),
          })}
        />
        <button type="submit" disabled={isSubmitting} className="btn btn-primary self-start">
          {t('newPassword.submit')}
        </button>
      </form>
      <button type="button" className="mt-6 min-h-11 text-sm underline" onClick={onRestart}>
        {t('mfa.back')}
      </button>
    </section>
  )
}

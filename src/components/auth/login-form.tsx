'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getSession, signIn, signOut } from 'next-auth/react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { TextField } from '@/components/forms/text-field'
import { isStaff } from '@/auth/guard'
import { STOREFRONT_ROUTES } from '@/configs/navigation'
import { useI18n, type MessageKey } from '@/i18n'
import { fieldMessage } from '@/components/commons/field-message'
import { safeCallbackUrl } from '@/utils/safe-redirect'
import { LoginFormSchema, type LoginFormInput } from '@/validations/auth'
import { FormAlert } from './form-alert'
import { MfaStep } from './mfa-step'
import { NewPasswordStep } from './new-password-step'
import { decodeMfaChallenge, type MfaChallenge, type MfaProof } from '@/auth/mfa-challenge'

const ERROR_MESSAGE_KEYS: Record<string, MessageKey> = {
  CredentialsSignin: 'auth.error.credentials',
  TOO_MANY_ATTEMPTS: 'auth.error.tooManyLoginAttempts',
  SERVICE_UNAVAILABLE: 'auth.error.loginUnavailable',
}

interface LoginFormProps {
  /** Where to go after signing in (already validated by the page). */
  callbackUrl: string
  /** The sign-in route this form is on, so "create account" keeps the callbackUrl. */
  registerHref?: string
  /** Staff sign-in uses the same flow with different words. */
  heading?: string
  submitLabel?: string
  /** Staff sign-in: an account without a staff role is signed out again with an explanation. */
  requireStaff?: boolean
  statusMessage?: string
}

export function LoginForm({
  callbackUrl,
  registerHref,
  heading,
  submitLabel,
  requireStaff = false,
  statusMessage,
}: LoginFormProps) {
  const router = useRouter()
  const { t } = useI18n()
  const [formError, setFormError] = useState<string>()
  const [challenge, setChallenge] = useState<MfaChallenge>()
  const [notice, setNotice] = useState<string>()
  const resolvedHeading =
    heading ?? (requireStaff ? t('auth.staffSignInHeading') : t('auth.signInHeading'))
  const resolvedSubmitLabel = submitLabel ?? t('auth.signInButton')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormInput>({
    resolver: zodResolver(LoginFormSchema),
    defaultValues: { email: '', password: '' },
  })

  async function onSubmit(values: LoginFormInput) {
    setFormError(undefined)
    setNotice(undefined)
    const result = await signIn('credentials', {
      redirect: false,
      email: values.email,
      password: values.password,
    })
    const required = decodeMfaChallenge(result?.error)
    if (required) {
      setChallenge(required)
      return
    }
    if (!result || result.error || !result.ok) {
      const key = ERROR_MESSAGE_KEYS[result?.error ?? ''] ?? 'auth.error.loginFallback'
      setFormError(t(key))
      return
    }
    await enter()
  }

  async function onVerify(proof: MfaProof): Promise<string | undefined> {
    const result = await signIn('credentials', {
      redirect: false,
      challengeToken: challenge!.token,
      ...proof,
    })
    if (result?.error === 'MFA_CHALLENGE_EXPIRED') {
      setChallenge(undefined)
      setFormError(t('mfa.expired'))
      return undefined
    }
    if (!result || result.error || !result.ok) {
      return t(
        result?.error === 'TOO_MANY_ATTEMPTS'
          ? 'auth.error.tooManyLoginAttempts'
          : 'mfa.invalidCode'
      )
    }
    await enter()
    return undefined
  }

  async function enter() {
    if (requireStaff) {
      const current = await getSession()
      if (!isStaff(current?.user)) {
        await signOut({ redirect: false })
        setFormError(t('auth.error.notStaff'))
        return
      }
    }
    router.push(safeCallbackUrl(callbackUrl))
    router.refresh()
  }

  function restart(message?: string) {
    setChallenge(undefined)
    setNotice(message)
  }

  if (challenge?.kind === 'PASSWORD')
    return (
      <NewPasswordStep
        token={challenge.token}
        onDone={() => restart(t('newPassword.done'))}
        onExpired={() => restart(t('newPassword.expired'))}
        onRestart={() => restart()}
      />
    )

  if (challenge) return <MfaStep challenge={challenge} onVerify={onVerify} onRestart={restart} />

  return (
    <section className="max-w-[28rem] border-t border-rule pt-6">
      <h1 className="text-3xl">{resolvedHeading}</h1>
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="mt-6 flex flex-col gap-5"
        aria-busy={isSubmitting}
      >
        {(notice ?? statusMessage) && (
          <p role="status" className="border-l-4 border-ink bg-paper-2 px-4 py-3 text-sm text-ink">
            {notice ?? statusMessage}
          </p>
        )}
        <FormAlert message={formError} />
        <TextField
          label={t('auth.email')}
          type="email"
          autoComplete="email"
          inputMode="email"
          error={fieldMessage(t, errors.email, { too_small: 'auth.validation.enterEmail', invalid_format: 'auth.validation.email' })}
          {...register('email')}
        />
        <TextField
          label={t('auth.password')}
          type="password"
          autoComplete="current-password"
          error={fieldMessage(t, errors.password, { too_small: 'auth.validation.enterPassword' })}
          {...register('password')}
        />
        <button type="submit" disabled={isSubmitting} className="btn btn-primary self-start">
          {isSubmitting ? t('auth.signingIn') : resolvedSubmitLabel}
        </button>
      </form>
      <p className="mt-4 text-sm text-ink-2">
        <Link href={STOREFRONT_ROUTES.forgotPassword}>{t('auth.forgotPassword')}</Link>
      </p>
      {registerHref !== undefined && (
        <p className="mt-6 text-sm text-ink-2">
          {t('auth.newHere')}{' '}
          <Link href={registerHref || STOREFRONT_ROUTES.register}>{t('auth.createAnAccount')}</Link>
        </p>
      )}
    </section>
  )
}

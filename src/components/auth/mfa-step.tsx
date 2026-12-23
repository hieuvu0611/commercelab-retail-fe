'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import Image from 'next/image'
import { toDataURL } from 'qrcode'
import { useState, type FormEvent } from 'react'
import { TextField } from '@/components/forms/text-field'
import { useI18n, type MessageKey } from '@/i18n'
import { activateMfa, enrollMfa } from '@/auth/mfa-api'
import type { MfaChallenge, MfaProof } from '@/auth/mfa-challenge'
import { ApiError } from '@/services/api/api-error'
import { FormAlert } from './form-alert'

function activationErrorKey(error: unknown): MessageKey {
  const code = error instanceof ApiError ? error.code : undefined
  if (code === 'MFA_CHALLENGE_EXPIRED') return 'mfa.expired'
  return code === 'TOO_MANY_ATTEMPTS' ? 'auth.error.tooManyLoginAttempts' : 'mfa.invalidCode'
}

interface MfaStepProps {
  challenge: MfaChallenge
  onVerify: (proof: MfaProof) => Promise<string | undefined>
  onRestart: (message?: string) => void
}

export function MfaStep(props: MfaStepProps) {
  return props.challenge.enrolled ? <MfaCodeForm {...props} /> : <MfaEnrolment {...props} />
}

function MfaCodeForm({ onVerify, onRestart }: MfaStepProps) {
  const { t } = useI18n()
  const [useRecovery, setUseRecovery] = useState(false)
  const [value, setValue] = useState('')
  const verify = useMutation({
    mutationFn: () => onVerify(useRecovery ? { recoveryCode: value } : { code: value }),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    verify.mutate()
  }

  return (
    <section className="max-w-[28rem] border-t-4 border-ink pt-6">
      <h1 className="text-3xl">{t('mfa.heading')}</h1>
      <p className="mt-2 text-ink-2">{t(useRecovery ? 'mfa.recoveryPrompt' : 'mfa.codePrompt')}</p>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-5" aria-busy={verify.isPending}>
        <FormAlert message={verify.data} />
        <TextField
          autoFocus
          label={t(useRecovery ? 'mfa.recoveryLabel' : 'mfa.codeLabel')}
          inputMode={useRecovery ? 'text' : 'numeric'}
          autoComplete="one-time-code"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <button
          type="submit"
          disabled={verify.isPending || !value.trim()}
          className="btn btn-primary self-start"
        >
          {t(verify.isPending ? 'mfa.verifying' : 'mfa.verify')}
        </button>
      </form>
      <div className="mt-6 flex flex-wrap gap-x-6 text-sm">
        <button
          type="button"
          className="min-h-11 underline"
          onClick={() => {
            setUseRecovery((current) => !current)
            setValue('')
            verify.reset()
          }}
        >
          {t(useRecovery ? 'mfa.useCode' : 'mfa.useRecovery')}
        </button>
        <button type="button" className="min-h-11 underline" onClick={() => onRestart()}>
          {t('mfa.back')}
        </button>
      </div>
    </section>
  )
}

function MfaEnrolment({ challenge, onRestart }: MfaStepProps) {
  const { t } = useI18n()
  const [code, setCode] = useState('')
  const enrolment = useQuery({
    queryKey: ['mfa-enrolment', challenge.token],
    queryFn: async () => {
      const setup = await enrollMfa(challenge.token)
      return { ...setup, qr: await toDataURL(setup.otpauthUri, { width: 208, margin: 1 }) }
    },
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  const activate = useMutation({ mutationFn: () => activateMfa(challenge.token, code) })

  function submit(event: FormEvent) {
    event.preventDefault()
    activate.mutate()
  }

  if (activate.data)
    return (
      <section className="max-w-[28rem] border-t-4 border-ink pt-6">
        <h1 className="text-3xl">{t('mfa.recoveryHeading')}</h1>
        <p className="mt-2 text-ink-2">{t('mfa.recoveryNotice')}</p>
        <ul className="font-label mt-4 grid grid-cols-1 gap-1 sm:grid-cols-2">
          {activate.data.map((recoveryCode) => (
            <li key={recoveryCode}>{recoveryCode}</li>
          ))}
        </ul>
        <button
          type="button"
          className="btn btn-primary mt-6"
          onClick={() => onRestart(t('mfa.setupDone'))}
        >
          {t('mfa.saved')}
        </button>
      </section>
    )

  return (
    <section className="max-w-[28rem] border-t-4 border-ink pt-6">
      <h1 className="text-3xl">{t('mfa.setupHeading')}</h1>
      <p className="mt-2 text-ink-2">{t('mfa.setupPrompt')}</p>
      {enrolment.isError && (
        <div className="mt-4">
          <FormAlert message={t('mfa.setupError')} />
        </div>
      )}
      {enrolment.isPending && (
        <p role="status" className="mt-4 text-ink-2">
          {t('mfa.preparing')}
        </p>
      )}
      {enrolment.data && (
        <>
          <Image
            src={enrolment.data.qr}
            alt={t('mfa.qrAlt')}
            width={208}
            height={208}
            unoptimized
            className="mt-4"
          />
          <p className="mt-3 text-sm text-muted">{t('mfa.manualKey')}</p>
          <p className="font-label break-all text-ink">{enrolment.data.secret}</p>
          <form onSubmit={submit} className="mt-5 flex flex-col gap-5">
            <FormAlert
              message={activate.isError ? t(activationErrorKey(activate.error)) : undefined}
            />
            <TextField
              label={t('mfa.codeLabel')}
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
            <button
              type="submit"
              disabled={activate.isPending || !code.trim()}
              className="btn btn-primary self-start"
            >
              {t(activate.isPending ? 'mfa.verifying' : 'mfa.enable')}
            </button>
          </form>
        </>
      )}
      <button type="button" className="mt-6 min-h-11 text-sm underline" onClick={() => onRestart()}>
        {t('mfa.back')}
      </button>
    </section>
  )
}

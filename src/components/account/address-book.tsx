'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { formatAddressLine } from '@/addresses/adapters'
import {
  ADDRESSES_KEY,
  createAddress,
  deleteAddress,
  listAddresses,
  updateAddress,
} from '@/addresses/address-api'
import { useCart } from '@/cart/cart-context'
import { FormAlert } from '@/components/auth/form-alert'
import { ConfirmDialog } from '@/components/commons/confirm-dialog'
import { useI18n } from '@/i18n'
import { MAX_ADDRESSES, type Address, type AddressInput } from '@/types/checkout'
import { AddressForm } from './address-form'

type Editing = { kind: 'new' } | { kind: 'edit'; address: Address }

const toInput = ({ id: _id, ...input }: Address): AddressInput => input

/** The customer's saved delivery addresses: add, edit, choose the default and delete. */
export function AddressBook() {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const { isSignedIn } = useCart()
  const [editing, setEditing] = useState<Editing | null>(null)
  const [deleting, setDeleting] = useState<Address | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [notice, setNotice] = useState<string>()
  const [error, setError] = useState<string>()
  // Wait for the session: a request sent before the access token is known would end the session with a 401.
  const addresses = useQuery({
    queryKey: ADDRESSES_KEY,
    queryFn: listAddresses,
    staleTime: 0,
    enabled: isSignedIn,
  })
  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY }),
    [queryClient]
  )

  async function save(values: AddressInput) {
    if (editing?.kind === 'edit') await updateAddress(editing.address.id, values)
    else await createAddress(values)
    setNotice(t(editing?.kind === 'edit' ? 'my.address.updated' : 'my.address.saved'))
    setError(undefined)
    setEditing(null)
    await refresh()
  }

  async function makeDefault(address: Address) {
    setNotice(undefined)
    setError(undefined)
    try {
      await updateAddress(address.id, { ...toInput(address), isDefault: true })
      setNotice(t('my.address.nowDefault', { name: address.recipient }))
      await refresh()
    } catch {
      setError(t('my.address.defaultError'))
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    setIsDeleting(true)
    setNotice(undefined)
    try {
      await deleteAddress(deleting.id)
      setNotice(t('my.address.deleted'))
      setError(undefined)
      await refresh()
    } catch {
      setError(t('my.address.deleteError'))
    } finally {
      setIsDeleting(false)
      setDeleting(null)
    }
  }

  if (addresses.isError)
    return (
      <div className="mt-8">
        <FormAlert message={t('my.address.loadError')} />
      </div>
    )
  if (!addresses.data)
    return (
      <p role="status" className="mt-8 text-ink-2">
        {t('my.address.loading')}
      </p>
    )

  const list = addresses.data
  const isFull = list.length >= MAX_ADDRESSES

  return (
    <div className="mt-8 max-w-[44rem]">
      <FormAlert message={error} />
      {notice && (
        <p
          role="status"
          className="mb-4 border-l-4 border-success bg-paper-2 px-4 py-3 text-sm text-ink"
        >
          {notice}
        </p>
      )}

      {list.length === 0 && !editing && (
        <p className="text-ink-2">{t('my.address.empty')}</p>
      )}
      <ul aria-label={t('my.address.listLabel')} className="flex flex-col gap-3">
        {list.map((address) => (
          <li key={address.id} className="border border-rule-2 p-4">
            <p className="font-label text-ink">
              {address.recipient}
              {address.isDefault && (
                <span className="ml-2 border border-rule-2 px-1.5 text-xs font-normal">
                  {t('my.address.default')}
                </span>
              )}
            </p>
            <p className="text-sm text-ink-2">{address.phone}</p>
            <p className="text-sm text-ink-2">{formatAddressLine(address)}</p>
            <div className="mt-2 flex flex-wrap gap-4">
              <button
                type="button"
                aria-label={t('my.address.editLabel', { name: address.recipient })}
                onClick={() => {
                  setNotice(undefined)
                  setEditing({ kind: 'edit', address })
                }}
                className="font-label min-h-11 text-sm underline"
              >
                {t('my.address.edit')}
              </button>
              {!address.isDefault && (
                <button
                  type="button"
                  aria-label={t('my.address.makeDefaultLabel', { name: address.recipient })}
                  onClick={() => void makeDefault(address)}
                  className="font-label min-h-11 text-sm underline"
                >
                  {t('my.address.makeDefault')}
                </button>
              )}
              <button
                type="button"
                aria-label={t('my.address.deleteLabel', { name: address.recipient })}
                onClick={() => setDeleting(address)}
                className="font-label min-h-11 text-sm underline"
              >
                {t('my.address.delete')}
              </button>
            </div>
          </li>
        ))}
      </ul>

      {editing ? (
        <section
          aria-label={t(editing.kind === 'new' ? 'my.address.new' : 'my.address.editTitle')}
          className="mt-6 border-t border-rule bg-paper-2 px-5 py-5"
        >
          <h2 className="text-xl">
            {t(editing.kind === 'new' ? 'my.address.new' : 'my.address.editTitle')}
          </h2>
          <div className="mt-4">
            <AddressForm
              key={editing.kind === 'edit' ? editing.address.id : 'new'}
              initial={editing.kind === 'edit' ? toInput(editing.address) : undefined}
              submitLabel={t('my.address.save')}
              onSubmit={save}
              onCancel={() => setEditing(null)}
            />
          </div>
        </section>
      ) : isFull ? (
        <p className="mt-4 text-sm text-ink-2">
          {t('my.address.full', { max: MAX_ADDRESSES })}
        </p>
      ) : (
        <button
          type="button"
          onClick={() => {
            setNotice(undefined)
            setEditing({ kind: 'new' })
          }}
          className="btn btn-primary mt-4"
        >
          {t('my.address.add')}
        </button>
      )}

      {deleting && (
        <ConfirmDialog
          title={t('my.address.deleteTitle')}
          confirmLabel={t('my.address.confirmDelete')}
          cancelLabel={t('my.common.cancel')}
          isBusy={isDeleting}
          onConfirm={() => void confirmDelete()}
          onCancel={() => !isDeleting && setDeleting(null)}
        >
          <p>
            {deleting.recipient}, {formatAddressLine(deleting)}.
            {deleting.isDefault && ` ${t('my.address.newDefaultNote')}`}
          </p>
        </ConfirmDialog>
      )}
    </div>
  )
}

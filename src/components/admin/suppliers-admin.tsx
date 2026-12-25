'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { createSupplier, listSuppliers, SUPPLIERS_KEY } from '@/procurement/procurement-api'
import type { Supplier } from '@/types/procurement'
import { useI18n } from '@/i18n'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'
import { StatusBadge } from './status-badge'
import { holdsAny, PROCUREMENT_ROLES } from '@/configs/admin-access'
import { PURCHASE_CREATOR_ROLES } from '@/configs/admin-actions'
import { apiErrorMessage } from '@/services/api/error-message'

export function SuppliersAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role={PROCUREMENT_ROLES} what={t('admin.sup.what')}>
      <SuppliersView />
    </StaffOnly>
  )
}

function SuppliersView() {
  const { data: session } = useSession()
  const canWrite = holdsAny(session?.user?.roles ?? [], PURCHASE_CREATOR_ROLES)
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const [showAddModal, setShowAddModal] = useState<boolean>(false)
  const [name, setName] = useState<string>('')
  const [code, setCode] = useState<string>('')
  const [email, setEmail] = useState<string>('')
  const [phone, setPhone] = useState<string>('')
  const [address, setAddress] = useState<string>('')
  const [formError, setFormError] = useState<string>('')

  const { data: suppliers = [], isLoading, error } = useQuery({
    queryKey: SUPPLIERS_KEY,
    queryFn: listSuppliers,
  })

  const addMutation = useMutation({
    mutationFn: createSupplier,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SUPPLIERS_KEY })
      setShowAddModal(false)
      setName('')
      setCode('')
      setEmail('')
      setPhone('')
      setAddress('')
      setFormError('')
    },
    onError: (err: unknown) => {
      const message = apiErrorMessage(err, t, 'admin.sup.addFailed')
      setFormError(message)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    if (!name.trim() || !code.trim()) {
      setFormError(t('admin.sup.required'))
      return
    }
    addMutation.mutate({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      contactEmail: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.sup.title')}
        intro={t('admin.sup.intro')}
        actions={
          <>
            <Link href="/admin/purchasing" className="btn btn-secondary">
              {t('admin.sup.purchaseOrders')}
            </Link>
            {canWrite && (
              <button type="button" onClick={() => setShowAddModal(true)} className="btn btn-primary">
                {t('admin.sup.add')}
              </button>
            )}
          </>
        }
      />

      {isLoading ? (
        <div className="p-8 text-center text-sm text-muted">{t('admin.sup.loading')}</div>
      ) : error ? (
        <div className="p-8 text-center text-sm text-error">{t('admin.sup.loadFailed')}</div>
      ) : suppliers.length === 0 ? (
        <div className="rounded-card border border-dashed border-rule-2 p-12 text-center text-sm text-muted">
          {t('admin.sup.empty')}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-rule bg-paper">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-rule bg-paper-2 text-xs font-semibold text-ink-2">
              <tr>
                <th className="px-4 py-3">{t('admin.sup.code')}</th>
                <th className="px-4 py-3">{t('admin.sup.name')}</th>
                <th className="px-4 py-3">{t('admin.sup.email')}</th>
                <th className="px-4 py-3">{t('admin.sup.phone')}</th>
                <th className="px-4 py-3">{t('admin.sup.address')}</th>
                <th className="px-4 py-3">{t('admin.inv.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {suppliers.map((s: Supplier) => (
                <tr key={s.supplierId} className="hover:bg-paper-2">
                  <td className="px-4 py-3 font-semibold text-ink">{s.code}</td>
                  <td className="px-4 py-3 font-medium text-ink">{s.name}</td>
                  <td className="px-4 py-3 text-ink-2">{s.contactEmail || '—'}</td>
                  <td className="px-4 py-3 text-ink-2">{s.phone || '—'}</td>
                  <td className="px-4 py-3 text-ink-2">{s.address || '—'}</td>
                  <td className="px-4 py-3">
                    <StatusBadge tone="success">{t('admin.sup.active')}</StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Supplier Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-lg rounded-card border border-rule bg-paper p-6 shadow-xl">
            <h3 className="font-heading text-lg font-semibold text-ink">{t('admin.sup.newTitle')}</h3>
            {formError && (
              <div className="mt-2 rounded-control border border-error bg-error-soft p-2 text-sm text-error">
                {formError}
              </div>
            )}
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="sup-name" className="font-label block text-sm font-medium text-ink">
                  {t('admin.sup.nameRequired')}
                </label>
                <input
                  id="sup-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('admin.sup.namePlaceholder')}
                  className="mt-1 block w-full"
                />
              </div>

              <div>
                <label htmlFor="sup-code" className="font-label block text-sm font-medium text-ink">
                  {t('admin.sup.codeRequired')}
                </label>
                <input
                  id="sup-code"
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={t('admin.sup.codePlaceholder')}
                  className="mt-1 block w-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sup-email" className="font-label block text-sm font-medium text-ink">
                    {t('admin.sup.email')}
                  </label>
                  <input
                    id="sup-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="supply@vendor.com"
                    className="mt-1 block w-full"
                  />
                </div>
                <div>
                  <label htmlFor="sup-phone" className="font-label block text-sm font-medium text-ink">
                    {t('admin.sup.phone')}
                  </label>
                  <input
                    id="sup-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0901234567"
                    className="mt-1 block w-full"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sup-address" className="font-label block text-sm font-medium text-ink">
                  {t('admin.sup.address')}
                </label>
                <textarea
                  id="sup-address"
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t('admin.sup.addressPlaceholder')}
                  className="mt-1 block w-full"
                />
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="btn btn-secondary"
                >
                  {t('admin.panel.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={addMutation.isPending}
                  className="btn btn-primary"
                >
                  {addMutation.isPending ? t('admin.sup.saving') : t('admin.sup.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

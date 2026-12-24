'use client'

import { useState } from 'react'
import { addSku, patchAdminProduct, removeSku, setSkuActive } from '@/catalog/admin-products-api'
import { formatVnd } from '@/catalog/money'
import { axesFromText } from '@/catalog/specs'
import { TextField } from '@/components/forms/text-field'
import { useI18n } from '@/i18n'
import type { Product } from '@/types/catalog'
import { SaveFeedback, type ProductSaver } from './product-editor-shared'
import { StatusBadge } from './status-badge'

export function VariantsTab({
  product,
  saver,
  isLocked,
}: {
  product: Product
  saver: ProductSaver
  isLocked: boolean
}) {
  const { t } = useI18n()
  const [axesText, setAxesText] = useState(product.variantAxes.join(', '))
  const [skuId, setSkuId] = useState('')
  const [values, setValues] = useState<Record<string, string>>({})

  const saveAxes = (event: React.FormEvent) => {
    event.preventDefault()
    void saver.save(
      () =>
        patchAdminProduct(product.id, {
          version: product.version,
          variantAxes: axesFromText(axesText),
        }),
      t('admin.catalog.variants.axesSaved')
    )
  }

  async function submitSku(event: React.FormEvent) {
    event.preventDefault()
    const saved = await saver.save(
      () => addSku(product.id, product.version, { skuId, attributes: values }),
      t('admin.catalog.variants.skuAdded')
    )
    if (saved) {
      setSkuId('')
      setValues({})
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <SaveFeedback saver={saver} />

      <form onSubmit={saveAxes} noValidate className="flex max-w-[34rem] flex-col gap-3">
        <TextField
          label={t('admin.catalog.variants.axes')}
          hint={t('admin.catalog.variants.axesHint')}
          value={axesText}
          disabled={isLocked}
          error={saver.fieldErrors.variantAxes?.[0]}
          onChange={(e) => setAxesText(e.target.value)}
        />
        <button
          type="submit"
          disabled={saver.busy || isLocked}
          className="btn btn-secondary self-start"
        >
          {t('admin.catalog.variants.saveAxes')}
        </button>
      </form>

      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
          <caption className="sr-only">{t('admin.catalog.variants.skus')}</caption>
          <thead>
            <tr className="border-b border-rule-2 text-ink">
              <th scope="col" className="font-label py-3 pr-4">
                {t('admin.catalog.variants.sku')}
              </th>
              {product.variantAxes.map((axis) => (
                <th key={axis} scope="col" className="font-label py-3 pr-4 capitalize">
                  {axis}
                </th>
              ))}
              <th scope="col" className="font-label py-3 pr-4">
                {t('admin.catalog.priceInclVat')}
              </th>
              <th scope="col" className="font-label py-3 pr-4">
                {t('admin.catalog.status')}
              </th>
              <th scope="col" className="py-3">
                <span className="sr-only">{t('admin.catalog.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {product.skus.length === 0 && (
              <tr>
                <td colSpan={product.variantAxes.length + 4} className="py-4 text-ink-2">
                  {t('admin.catalog.variants.empty')}
                </td>
              </tr>
            )}
            {product.skus.map((sku) => (
              <tr key={sku.skuId} className="border-b border-rule">
                <th scope="row" className="py-3 pr-4 font-normal text-ink">
                  {sku.skuId}
                </th>
                {product.variantAxes.map((axis) => (
                  <td key={axis} className="py-3 pr-4">
                    {sku.attributes[axis]}
                  </td>
                ))}
                <td className="py-3 pr-4">
                  {sku.unitPriceVnd === null
                    ? t('admin.catalog.notSet')
                    : formatVnd(sku.unitPriceVnd)}
                </td>
                <td className="py-3 pr-4">
                  <StatusBadge tone={sku.isActive ? 'success' : 'neutral'}>
                    {sku.isActive ? t('admin.catalog.active') : t('admin.catalog.inactive')}
                  </StatusBadge>
                </td>
                <td className="py-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={saver.busy || isLocked}
                      aria-label={t(
                        sku.isActive
                          ? 'admin.catalog.variants.deactivateSku'
                          : 'admin.catalog.variants.activateSku',
                        { sku: sku.skuId }
                      )}
                      onClick={() =>
                        void saver.save(
                          () => setSkuActive(product.id, product.version, sku.skuId, !sku.isActive),
                          t('admin.catalog.variants.skuUpdated')
                        )
                      }
                      className="btn-row"
                    >
                      {sku.isActive ? t('admin.catalog.deactivate') : t('admin.catalog.activate')}
                    </button>
                    <button
                      type="button"
                      disabled={saver.busy || isLocked}
                      aria-label={t('admin.catalog.variants.removeSku', { sku: sku.skuId })}
                      onClick={() =>
                        void saver.save(
                          () => removeSku(product.id, product.version, sku.skuId),
                          t('admin.catalog.variants.skuRemoved')
                        )
                      }
                      className="btn-row text-error"
                    >
                      {t('admin.catalog.remove')}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form
        onSubmit={submitSku}
        noValidate
        className="flex max-w-[34rem] flex-col gap-4 border-t border-rule pt-6"
      >
        <h3 className="text-lg">{t('admin.catalog.variants.addTitle')}</h3>
        <TextField
          label={t('admin.catalog.variants.skuCode')}
          value={skuId}
          disabled={isLocked}
          error={saver.fieldErrors.skuId?.[0]}
          onChange={(e) => setSkuId(e.target.value)}
        />
        {product.variantAxes.map((axis) => (
          <TextField
            key={axis}
            label={axis.charAt(0).toUpperCase() + axis.slice(1)}
            value={values[axis] ?? ''}
            disabled={isLocked}
            onChange={(e) => setValues({ ...values, [axis]: e.target.value })}
          />
        ))}
        {saver.fieldErrors.attributes?.[0] && (
          <p role="alert" className="text-sm text-error">
            {saver.fieldErrors.attributes[0]}
          </p>
        )}
        <button
          type="submit"
          disabled={saver.busy || isLocked}
          className="btn btn-primary self-start"
        >
          {t('admin.catalog.variants.add')}
        </button>
        <p className="text-sm text-muted">{t('admin.catalog.variants.pricesHint')}</p>
      </form>
    </div>
  )
}

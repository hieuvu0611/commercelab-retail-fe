'use client'

import { useState } from 'react'
import { runWorkflow, type WorkflowAction } from '@/catalog/admin-products-api'
import { useI18n, type MessageKey } from '@/i18n'
import { ApiError } from '@/services/api/api-error'
import type { Product } from '@/types/catalog'
import {
  SaveFeedback,
  STATUS_LABELS,
  STATUS_TONES,
  TextArea,
  type ProductSaver,
} from './product-editor-shared'
import { StatusBadge } from './status-badge'

const PROBLEM_LABELS: Record<string, MessageKey> = {
  name: 'admin.catalog.publish.field.name',
  description: 'admin.catalog.publish.field.description',
  primaryCategoryId: 'admin.catalog.publish.field.primaryCategoryId',
  images: 'admin.catalog.publish.field.images',
  skus: 'admin.catalog.publish.field.skus',
}

const NOTICES: Record<WorkflowAction, MessageKey> = {
  'submit-review': 'admin.catalog.publish.notice.submit-review',
  publish: 'admin.catalog.publish.notice.publish',
  reject: 'admin.catalog.publish.notice.reject',
  unpublish: 'admin.catalog.publish.notice.unpublish',
}

export function StatusTab({ product, saver }: { product: Product; saver: ProductSaver }) {
  const { t } = useI18n()
  const [reason, setReason] = useState('')
  const problems =
    saver.error instanceof ApiError && saver.error.code === 'PUBLISH_VALIDATION_FAILED'
      ? Object.entries(saver.error.fieldErrors)
      : []

  const run = (action: WorkflowAction) =>
    void saver.save(
      () => runWorkflow(product.id, product.version, action, reason.trim() || undefined),
      t(NOTICES[action])
    )

  return (
    <div className="flex max-w-[40rem] flex-col gap-5">
      <p className="flex flex-wrap items-center gap-2 text-ink">
        {t('admin.catalog.publish.current')}
        <StatusBadge tone={STATUS_TONES[product.status]}>
          {t(STATUS_LABELS[product.status])}
        </StatusBadge>
      </p>
      {product.rejectionReason && product.status === 'DRAFT' && (
        <p className="border-l-4 border-error bg-paper-2 px-4 py-3 text-sm text-ink">
          {t('admin.catalog.publish.sentBack', { reason: product.rejectionReason })}
        </p>
      )}
      <SaveFeedback saver={saver} />

      {problems.length > 0 && (
        <div role="alert" className="border-l-4 border-error bg-paper-2 px-4 py-3">
          <p className="font-label text-ink">
            {t('admin.catalog.publish.blocked')}
          </p>
          <ul className="mt-2 list-disc pl-5 text-sm text-ink">
            {problems.flatMap(([field, messages]) =>
              messages.map((message) => (
                <li key={`${field}-${message}`}>
                  <span className="font-label">
                    {PROBLEM_LABELS[field] ? t(PROBLEM_LABELS[field]) : field}:
                  </span>{' '}
                  {message}
                </li>
              ))
            )}
          </ul>
        </div>
      )}

      {product.status === 'IN_REVIEW' && (
        <TextArea
          id="ta-reason-required-to-send-back-"
          label={t('admin.catalog.publish.reason')}
          value={reason}
          error={saver.fieldErrors.reason?.[0]}
          onChange={(e) => setReason(e.target.value)}
        />
      )}

      <div className="flex flex-wrap gap-3">
        {(product.status === 'DRAFT' || product.status === 'UNPUBLISHED') && (
          <button
            type="button"
            disabled={saver.busy}
            onClick={() => run('submit-review')}
            className="btn btn-primary"
          >
            {t('admin.catalog.publish.submit')}
          </button>
        )}
        {product.status === 'IN_REVIEW' && (
          <>
            <button
              type="button"
              disabled={saver.busy}
              onClick={() => run('publish')}
              className="btn btn-primary"
            >
              {t('admin.catalog.publish.publish')}
            </button>
            <button
              type="button"
              disabled={saver.busy}
              onClick={() => run('reject')}
              className="btn btn-secondary"
            >
              {t('admin.catalog.publish.reject')}
            </button>
          </>
        )}
        {product.status === 'PUBLISHED' && (
          <button
            type="button"
            disabled={saver.busy}
            onClick={() => run('unpublish')}
            className="btn btn-secondary"
          >
            {t('admin.catalog.publish.unpublish')}
          </button>
        )}
      </div>
      {product.status === 'PUBLISHED' && (
        <p className="text-sm text-muted">
          {t('admin.catalog.publish.unpublishHint')}
        </p>
      )}
    </div>
  )
}

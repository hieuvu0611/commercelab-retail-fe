'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  createCategory,
  deleteCategory,
  listAdminCategories,
  moveCategory,
  renameCategory,
  setCategoryActive,
} from '@/catalog/admin-api'
import { flattenTree, subtreeIds } from '@/catalog/category-tree'
import { FormAlert } from '@/components/auth/form-alert'
import { TextField } from '@/components/forms/text-field'
import { useI18n, type MessageKey } from '@/i18n'
import { ApiError } from '@/services/api/api-error'
import type { CategoryNode } from '@/types/catalog'
import { AdminPanel } from './admin-panel'
import { catalogFailureMessage } from './catalog-errors'
import { PageHeader } from './page-header'
import { StaffOnly } from './staff-only'
import { StatusBadge } from './status-badge'

const MAX_DEPTH = 3
const QUERY_KEY = ['admin-categories']

type Panel =
  | { kind: 'create'; parent: CategoryNode | null }
  | { kind: 'rename' | 'move' | 'toggle' | 'delete'; node: CategoryNode }

interface FormValues {
  name: string
  parentId: string
}

function ParentSelect({
  tree,
  value,
  exclude,
  error,
  onChange,
}: {
  tree: CategoryNode[]
  value: string
  exclude?: Set<string>
  error?: string
  onChange: (value: string) => void
}) {
  const { t } = useI18n()
  const options = flattenTree(tree).filter(
    (node) => node.depth < MAX_DEPTH && !exclude?.has(node.id)
  )
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="parent-category" className="font-label text-sm text-ink">
        {t('admin.catalog.categories.parent')}
      </label>
      <select
        id="parent-category"
        value={value}
        aria-invalid={error ? true : undefined}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full border border-rule-2 bg-paper px-3 text-ink"
      >
        <option value="">{t('admin.catalog.categories.topLevel')}</option>
        {options.map((node) => (
          <option key={node.id} value={node.id}>
            {`${'– '.repeat(node.depth - 1)}${node.name}`}
          </option>
        ))}
      </select>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  )
}

function CategoryPanel({
  panel,
  tree,
  onSubmit,
  onCancel,
}: {
  panel: Panel
  tree: CategoryNode[]
  onSubmit: (values: FormValues) => Promise<void>
  onCancel: () => void
}) {
  const { t } = useI18n()
  const node = panel.kind === 'create' ? null : panel.node
  const nodeName = { name: node?.name ?? '' }
  const [values, setValues] = useState<FormValues>({
    name: panel.kind === 'rename' ? panel.node.name : '',
    parentId:
      panel.kind === 'create'
        ? (panel.parent?.id ?? '')
        : panel.kind === 'move'
          ? (panel.node.parentId ?? '')
          : '',
  })
  const [busy, setBusy] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState<string>()

  const titles = {
    create: t('admin.catalog.categories.title.create'),
    rename: t('admin.catalog.categories.title.rename', nodeName),
    move: t('admin.catalog.categories.title.move', nodeName),
    toggle: node?.isActive
      ? t('admin.catalog.categories.title.deactivate', nodeName)
      : t('admin.catalog.categories.title.activate', nodeName),
    delete: t('admin.catalog.categories.title.delete', nodeName),
  }
  const submitLabels = {
    create: t('admin.catalog.categories.submit.create'),
    rename: t('admin.catalog.categories.submit.rename'),
    move: t('admin.catalog.categories.submit.move'),
    toggle: node?.isActive ? t('admin.catalog.deactivate') : t('admin.catalog.activate'),
    delete: t('admin.catalog.categories.submit.delete'),
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setFormError(undefined)
    setFieldErrors({})
    try {
      await onSubmit(values)
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0) {
        setFieldErrors({ ...error.fieldErrors })
      } else {
        setFormError(catalogFailureMessage(error, t))
      }
      setBusy(false)
    }
  }

  return (
    <AdminPanel title={titles[panel.kind]} onCancel={onCancel}>
      <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-5" aria-busy={busy}>
        <FormAlert message={formError} />
        {panel.kind === 'toggle' && (
          <p className="text-ink-2">
            {node?.isActive
              ? t('admin.catalog.categories.hideWarning')
              : t('admin.catalog.categories.showNotice')}
          </p>
        )}
        {panel.kind === 'delete' && (
          <p className="text-ink-2">
            {t('admin.catalog.categories.deleteWarning')}
          </p>
        )}
        {(panel.kind === 'create' || panel.kind === 'rename') && (
          <TextField
            label={t('admin.catalog.categories.name')}
            autoComplete="off"
            autoFocus
            value={values.name}
            error={fieldErrors.name?.[0]}
            onChange={(event) => setValues({ ...values, name: event.target.value })}
          />
        )}
        {(panel.kind === 'create' || panel.kind === 'move') && (
          <ParentSelect
            tree={tree}
            value={values.parentId}
            exclude={panel.kind === 'move' ? subtreeIds(panel.node) : undefined}
            error={fieldErrors.parentId?.[0]}
            onChange={(parentId) => setValues({ ...values, parentId })}
          />
        )}
        <button
          type="submit"
          disabled={busy}
          className={`btn self-start ${panel.kind === 'delete' ? 'btn-secondary text-error' : 'btn-primary'}`}
        >
          {busy ? t('admin.catalog.saving') : submitLabels[panel.kind]}
        </button>
      </form>
    </AdminPanel>
  )
}

function Branch({ nodes, onAction }: { nodes: CategoryNode[]; onAction: (panel: Panel) => void }) {
  const { t } = useI18n()
  return (
    <ul>
      {nodes.map((node) => (
        <li key={node.id} className="border-b border-rule">
          <div className="flex flex-wrap items-center gap-x-4 py-1">
            <span
              className={`font-label ${node.isActive ? 'text-ink' : 'text-muted line-through'}`}
            >
              {node.name}
            </span>
            <span className="text-sm text-muted">/{node.path}</span>
            {!node.isActive && <StatusBadge>{t('admin.catalog.inactive')}</StatusBadge>}
            <span className="ml-auto flex flex-wrap gap-2 py-1">
              {node.depth < MAX_DEPTH && (
                <ActionButton
                  label={t('admin.catalog.categories.action.addSub')}
                  name={node.name}
                  onClick={() => onAction({ kind: 'create', parent: node })}
                />
              )}
              <ActionButton
                label={t('admin.catalog.categories.action.rename')}
                name={node.name}
                onClick={() => onAction({ kind: 'rename', node })}
              />
              <ActionButton
                label={t('admin.catalog.categories.action.move')}
                name={node.name}
                onClick={() => onAction({ kind: 'move', node })}
              />
              <ActionButton
                label={node.isActive ? t('admin.catalog.deactivate') : t('admin.catalog.activate')}
                name={node.name}
                onClick={() => onAction({ kind: 'toggle', node })}
              />
              <ActionButton
                label={t('admin.catalog.categories.action.delete')}
                name={node.name}
                danger
                onClick={() => onAction({ kind: 'delete', node })}
              />
            </span>
          </div>
          {node.children.length > 0 && (
            <div className="ml-6">
              <Branch nodes={node.children} onAction={onAction} />
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}

function ActionButton({
  label,
  name,
  danger,
  onClick,
}: {
  label: string
  name: string
  danger?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label} ${name}`}
      className={danger ? 'btn-row text-error' : 'btn-row'}
    >
      {label}
    </button>
  )
}

export function CategoriesAdmin() {
  const { t } = useI18n()
  return (
    <StaffOnly role="PRODUCT_STAFF" what={t('admin.catalog.categories.what')}>
      <CategoryTree />
    </StaffOnly>
  )
}

function CategoryTree() {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const [panel, setPanel] = useState<Panel | null>(null)
  const [notice, setNotice] = useState<string>()
  const categories = useQuery({ queryKey: QUERY_KEY, queryFn: listAdminCategories })

  const run = useMutation({
    mutationFn: async ({ current, values }: { current: Panel; values: FormValues }) => {
      const parentId = values.parentId || null
      switch (current.kind) {
        case 'create':
          return createCategory({ name: values.name, parentId })
        case 'rename':
          return renameCategory(current.node.id, values.name)
        case 'move':
          return moveCategory(current.node.id, parentId)
        case 'toggle':
          return setCategoryActive(current.node.id, !current.node.isActive)
        case 'delete':
          return deleteCategory(current.node.id)
      }
    },
  })

  const NOTICES: Record<Panel['kind'], MessageKey> = {
    create: 'admin.catalog.categories.created',
    rename: 'admin.catalog.categories.renamed',
    move: 'admin.catalog.categories.moved',
    toggle: 'admin.catalog.categories.updated',
    delete: 'admin.catalog.categories.deleted',
  }

  async function submit(values: FormValues) {
    if (!panel) return
    await run.mutateAsync({ current: panel, values })
    setNotice(t(NOTICES[panel.kind]))
    setPanel(null)
    await queryClient.invalidateQueries({ queryKey: QUERY_KEY })
  }

  const open = (next: Panel) => {
    setNotice(undefined)
    setPanel(next)
  }

  return (
    <div>
      <PageHeader
        title={t('admin.catalog.categories.title')}
        intro={t('admin.catalog.categories.intro')}
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => open({ kind: 'create', parent: null })}
          >
            {t('admin.catalog.categories.addTop')}
          </button>
        }
      />

      {notice && (
        <p
          role="status"
          className="mt-4 max-w-[40rem] border-l-4 border-success bg-paper-2 px-4 py-3 text-sm text-ink"
        >
          {notice}
        </p>
      )}

      {panel && categories.data && (
        <CategoryPanel
          key={`${panel.kind}-${'node' in panel ? panel.node.id : (panel.parent?.id ?? 'root')}`}
          panel={panel}
          tree={categories.data}
          onSubmit={submit}
          onCancel={() => setPanel(null)}
        />
      )}

      <div className="mt-8">
        {categories.isError ? (
          <FormAlert message={t('admin.catalog.categories.loadError')} />
        ) : !categories.data ? (
          <p role="status" className="text-ink-2">
            {t('admin.catalog.categories.loading')}
          </p>
        ) : categories.data.length === 0 ? (
          <p className="text-ink-2">{t('admin.catalog.categories.empty')}</p>
        ) : (
          <Branch nodes={categories.data} onAction={open} />
        )}
      </div>
    </div>
  )
}

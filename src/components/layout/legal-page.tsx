'use client'

import { LEGAL_DOCUMENTS, type LegalDocumentId } from '@/content/legal'
import { useI18n } from '@/i18n'

export function LegalPage({ document }: { document: LegalDocumentId }) {
  const { locale, t } = useI18n()
  const { title, sections } = LEGAL_DOCUMENTS[document][locale]

  return (
    <article className="max-w-[44rem]">
      <p role="note" className="border-l-4 border-ink bg-paper-2 px-4 py-3 text-sm text-ink">
        {t('legal.draftBanner')}
      </p>
      <h1 className="mt-6 text-3xl">{title}</h1>
      {sections.map((section) => (
        <section key={section.heading} className="mt-8">
          <h2 className="text-lg">{section.heading}</h2>
          <p className="mt-2 text-ink-2">{section.body}</p>
        </section>
      ))}
    </article>
  )
}

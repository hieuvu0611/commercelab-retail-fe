import { render, screen } from '@testing-library/react'
import { LEGAL_DOCUMENTS } from '@/content/legal'
import { I18nProvider } from '@/i18n'
import { LegalPage } from '../legal-page'

const IDS = ['terms', 'privacy', 'returns'] as const

describe('LegalPage', () => {
  it.each(IDS)('shows the %s draft in English under the draft banner', (id) => {
    render(<LegalPage document={id} />)

    expect(screen.getByRole('note')).toHaveTextContent(
      'Draft placeholder text for owner review. Not legal advice.'
    )
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      LEGAL_DOCUMENTS[id].en.title
    )
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(
      LEGAL_DOCUMENTS[id].en.sections.length
    )
  })

  it.each(IDS)('shows the %s draft in Vietnamese', (id) => {
    render(
      <I18nProvider initialLocale="vi">
        <LegalPage document={id} />
      </I18nProvider>
    )

    expect(screen.getByRole('note')).toHaveTextContent('Bản nháp giữ chỗ')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      LEGAL_DOCUMENTS[id].vi.title
    )
  })

  it('keeps both languages section for section', () => {
    for (const id of IDS) {
      expect(LEGAL_DOCUMENTS[id].vi.sections).toHaveLength(LEGAL_DOCUMENTS[id].en.sections.length)
    }
  })
})

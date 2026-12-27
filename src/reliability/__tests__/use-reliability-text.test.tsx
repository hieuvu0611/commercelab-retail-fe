import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { I18nProvider } from '@/i18n'
import { useReliabilityText } from '../use-reliability-text'

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider initialLocale="en">{children}</I18nProvider>
)

it.each([
  ["['200']", '200'],
  ["['401 INVALID_SIGNATURE', '500']", '401 INVALID_SIGNATURE, 500'],
  ['[125000]', '125,000'],
  ['503 DEPENDENCY_UNAVAILABLE', '503 DEPENDENCY_UNAVAILABLE'],
])('shows the measured value %s as plain text', (actual, shown) => {
  const { result } = renderHook(() => useReliabilityText(), { wrapper })
  expect(result.current.measurement(actual)).toBe(shown)
})

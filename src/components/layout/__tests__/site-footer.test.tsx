import { render, screen, within } from '@testing-library/react'
import { SiteFooter } from '../site-footer'

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: null, status: 'unauthenticated' }),
}))

describe('SiteFooter', () => {
  it('links the legal pages in a Legal column', () => {
    render(<SiteFooter />)

    const legal = within(screen.getByRole('navigation', { name: 'Legal' }))
    expect(legal.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms')
    expect(legal.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy')
    expect(legal.getByRole('link', { name: 'Returns' })).toHaveAttribute('href', '/returns')
  })
})

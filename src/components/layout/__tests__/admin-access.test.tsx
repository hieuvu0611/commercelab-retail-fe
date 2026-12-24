import { render, screen } from '@testing-library/react'

const mockRoles = jest.fn<string[], []>()

jest.mock('next/navigation', () => ({
  usePathname: () => '/admin',
}))
jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { roles: mockRoles() } }, status: 'authenticated' }),
}))

import { AdminSidebar } from '../admin-sidebar'
import { landingPathFor } from '@/configs/admin-access'

const links = () => screen.queryAllByRole('link').map((link) => link.getAttribute('href'))

describe('backoffice navigation by role', () => {
  it('offers an access administrator only what they can open', () => {
    mockRoles.mockReturnValue(['ACCESS_ADMIN'])

    render(<AdminSidebar />)

    expect(links()).toEqual(['/admin/users', '/admin/reliability', '/admin/audit-log'])
  })

  it('points Inventory at the first stock page the role can open', () => {
    mockRoles.mockReturnValue(['OPS_MGR'])

    render(<AdminSidebar />)

    expect(screen.getByRole('link', { name: 'Inventory' })).toHaveAttribute(
      'href',
      '/admin/inventory/receiving'
    )
  })

  it('lands each role on a page it can open', () => {
    expect(landingPathFor(['ACCESS_ADMIN'])).toBe('/admin/users')
    expect(landingPathFor(['OPS_MGR'])).toBe('/admin')
    expect(landingPathFor(['SUPPORT_AGENT'])).toBe('/admin/orders')
    expect(landingPathFor(['CUSTOMER'])).toBe('/admin')
  })
})

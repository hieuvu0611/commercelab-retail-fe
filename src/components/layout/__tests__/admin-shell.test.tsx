import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next/navigation', () => ({ usePathname: () => '/admin' }))
jest.mock('next-auth/react', () => ({
  signOut: jest.fn(),
  useSession: () => ({ data: { user: { roles: ['OPS_MGR'] } } }),
}))

import { AdminShell } from '../admin-shell'

it('opens the phone menu inside the sticky header, so it shows at any scroll position', async () => {
  const user = userEvent.setup()
  render(<AdminShell>content</AdminShell>)
  const header = screen.getByRole('banner')
  const button = screen.getByRole('button', { name: 'Menu' })
  expect(within(header).queryByRole('navigation')).not.toBeInTheDocument()

  await user.click(button)

  const menu = within(header).getByRole('navigation', { name: 'Backoffice' })
  expect(button).toHaveAttribute('aria-controls', menu.id)
  await user.tab()
  expect(within(menu).getAllByRole('link')[0]).toHaveFocus()

  await user.keyboard('{Escape}')
  expect(within(header).queryByRole('navigation')).not.toBeInTheDocument()
  expect(button).toHaveFocus()
})

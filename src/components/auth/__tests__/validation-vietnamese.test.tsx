import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nProvider } from '@/i18n'
import { vi } from '@/i18n/dictionaries/vi'
import { LoginForm } from '../login-form'
import { RegisterForm } from '../register-form'

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }))
jest.mock('next-auth/react', () => ({ signIn: jest.fn(), getSession: jest.fn() }))

const inVietnamese = (form: React.ReactElement) => render(<I18nProvider initialLocale="vi">{form}</I18nProvider>)

describe('sign-in validation in Vietnamese', () => {
  it('explains empty and malformed input on the sign-in form', async () => {
    const user = userEvent.setup()
    inVietnamese(<LoginForm callbackUrl="/" />)
    const submit = screen.getByRole('button', { name: vi['header.signIn'] })

    await user.click(submit)
    expect(await screen.findByText(vi['auth.validation.enterEmail'])).toBeInTheDocument()
    expect(screen.getByText(vi['auth.validation.enterPassword'])).toBeInTheDocument()

    await user.type(screen.getByLabelText('Email'), 'abc')
    await user.click(submit)
    expect(await screen.findByText(vi['auth.validation.email'])).toBeInTheDocument()
  })

  it('explains short and mismatched passwords on the register form', async () => {
    const user = userEvent.setup()
    const { container } = inVietnamese(<RegisterForm callbackUrl="/" loginHref="/login" />)
    const [first, second] = Array.from(container.querySelectorAll('input[type="password"]'))

    await user.type(first, 'short')
    await user.type(second, 'different')
    await user.click(container.querySelector('button[type="submit"]') as HTMLButtonElement)

    expect(await screen.findByText(vi['auth.validation.passwordMin'])).toBeInTheDocument()
    expect(screen.getByText(vi['auth.validation.mismatch'])).toBeInTheDocument()
    expect(screen.getByText(vi['auth.validation.enterName'])).toBeInTheDocument()
  })
})

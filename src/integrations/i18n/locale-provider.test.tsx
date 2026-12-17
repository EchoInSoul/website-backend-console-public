import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useTranslation } from 'react-i18next'
import { DEFAULT_LOCALE } from './locale-config'
import { LocaleProvider } from './locale-provider'
import { useLocaleStore } from './locale-store'
import { useLocale } from './use-locale'

function LocaleProbe() {
  const { t } = useTranslation()
  const { locale, setLocale } = useLocale()

  return (
    <div>
      <span>{t('common.backHome')}</span>
      <span>{locale}</span>
      <button type="button" onClick={() => void setLocale('en')}>
        switch-locale
      </button>
    </div>
  )
}

describe('LocaleProvider', () => {
  beforeEach(() => {
    window.localStorage.removeItem('console-locale')
    useLocaleStore.setState({ locale: DEFAULT_LOCALE })
  })

  afterEach(() => {
    cleanup()
    window.localStorage.removeItem('console-locale')
    useLocaleStore.setState({ locale: DEFAULT_LOCALE })
  })

  it('loads zh-CN by default and loads English resources on demand', async () => {
    const user = userEvent.setup()

    render(
      <LocaleProvider>
        <LocaleProbe />
      </LocaleProvider>,
    )

    expect(await screen.findByText('返回首页')).toBeInTheDocument()
    expect(screen.getByText('zh-CN')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'switch-locale' }))

    expect(await screen.findByText('Back to home')).toBeInTheDocument()
    expect(screen.getByText('en')).toBeInTheDocument()
  })

  it('hydrates a stored locale before rendering children', async () => {
    window.localStorage.setItem('console-locale', 'en')

    render(
      <LocaleProvider>
        <LocaleProbe />
      </LocaleProvider>,
    )

    expect(await screen.findByText('Back to home')).toBeInTheDocument()
    expect(screen.getByText('en')).toBeInTheDocument()
  })

  it('falls back to the default locale for an invalid stored value', async () => {
    window.localStorage.setItem('console-locale', 'fr')

    render(
      <LocaleProvider>
        <LocaleProbe />
      </LocaleProvider>,
    )

    expect(await screen.findByText('返回首页')).toBeInTheDocument()
    expect(screen.getByText('zh-CN')).toBeInTheDocument()
  })
})

import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { useTranslation } from 'react-i18next'
import { LocaleProvider } from './locale-provider'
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
  afterEach(() => {
    cleanup()
    window.localStorage.removeItem('console-locale')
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
})

import { useTranslation } from 'react-i18next'
import { Button } from '#/components/ui/button'
import { useLocale } from '#/integrations/i18n/use-locale'

export function LocaleToggle() {
  const { locale, setLocale } = useLocale()
  const { t } = useTranslation()
  const nextLocale = locale === 'zh-CN' ? 'en' : 'zh-CN'

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={() => void setLocale(nextLocale)}
      aria-label={t('common.language.toggle')}
      className="h-8 px-2 text-xs font-medium"
    >
      {locale === 'zh-CN' ? 'EN' : '中'}
    </Button>
  )
}

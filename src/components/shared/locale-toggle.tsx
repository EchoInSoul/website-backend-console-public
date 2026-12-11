import { useLocale } from '#/integrations/i18n/use-locale'
import { useLocaleText } from '#/integrations/i18n/use-locale-text'
import { Button } from '#/components/ui/button'

export function LocaleToggle() {
  const { locale, setLocale } = useLocale()
  const { t } = useLocaleText()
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

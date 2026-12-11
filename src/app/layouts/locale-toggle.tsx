import { Languages } from 'lucide-react'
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
      size="icon"
      onClick={() => void setLocale(nextLocale)}
      aria-label={t('common.language.toggle')}
      title={t('common.language.toggle')}
      className="size-8"
    >
      <Languages className="size-[18px]" aria-hidden="true" />
    </Button>
  )
}

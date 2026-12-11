import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { i18n } from '#/integrations/i18n/i18n'
import { useLocale } from '#/integrations/i18n/use-locale'

export function LocaleToggle() {
  const { locale, setLocale } = useLocale()
  const { t } = useTranslation()
  const nextLocale = locale === 'zh-CN' ? 'en' : 'zh-CN'

  async function cycleLocale() {
    await setLocale(nextLocale)
    toast.info(
      i18n.t('common.language.switchedTo', {
        language: i18n.t(
          nextLocale === 'zh-CN'
            ? 'common.language.zhCN'
            : 'common.language.en',
        ),
      }),
    )
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => void cycleLocale()}
      aria-label={t('common.language.toggle')}
      title={t('common.language.toggle')}
      className="size-8"
    >
      <Languages className="size-[18px]" aria-hidden="true" />
    </Button>
  )
}

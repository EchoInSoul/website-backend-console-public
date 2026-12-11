import { Contrast, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { useTheme } from '#/integrations/theme/use-theme'
import type { Theme } from '#/integrations/theme/use-theme'

const themeOrder: readonly Theme[] = ['light', 'dark', 'system']

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const { t } = useTranslation()
  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Contrast

  function cycleTheme() {
    const next = themeOrder[(themeOrder.indexOf(theme) + 1) % themeOrder.length]
    setTheme(next)
    toast.info(
      t('common.theme.switchedTo', {
        theme: t(`common.theme.${next}`),
      }),
    )
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={cycleTheme}
      aria-label={t('common.theme.toggle')}
      title={t(`common.theme.${theme}`)}
      className="size-8"
    >
      <ThemeIcon className="size-[18px]" aria-hidden="true" />
    </Button>
  )
}

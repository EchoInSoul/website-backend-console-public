import { cn } from '#/lib/utils'
import type { ComponentProps, ReactNode } from 'react'

type SettingsPageHeaderProps = Omit<
  ComponentProps<'header'>,
  'children' | 'title'
> & {
  title: ReactNode
  left: ReactNode
  right?: ReactNode
}

function SettingsPageHeader({
  title,
  left,
  right,
  className,
  ...props
}: SettingsPageHeaderProps) {
  const hasRight =
    right !== null && right !== undefined && right !== false && right !== ''

  return (
    <header
      {...props}
      data-slot="settings-page-header"
      className={cn(
        '@container/settings-page-header flex flex-col gap-6',
        className,
      )}
    >
      <h1
        data-slot="settings-page-header-title"
        className="text-2xl font-semibold tracking-tight"
      >
        {title}
      </h1>

      <div
        data-slot="settings-page-header-layout"
        className="flex flex-col gap-6 @3xl/settings-page-header:flex-row @3xl/settings-page-header:items-center @3xl/settings-page-header:justify-between"
      >
        <div
          data-slot="settings-page-header-left-slot"
          className="min-w-0 flex-1"
        >
          {left}
        </div>

        {hasRight ? (
          <div
            data-slot="settings-page-header-right-slot"
            className="flex min-w-0 max-w-full flex-wrap items-center gap-x-6 gap-y-3 @3xl/settings-page-header:justify-end"
          >
            {right}
          </div>
        ) : null}
      </div>
    </header>
  )
}

export { SettingsPageHeader }
export type { SettingsPageHeaderProps }

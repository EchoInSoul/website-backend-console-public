import { cn } from '#/lib/utils'
import type { ComponentProps, ReactNode } from 'react'

type SettingsPageHeaderProps = Omit<
  ComponentProps<'header'>,
  'children' | 'title'
> & {
  title: ReactNode
  description?: ReactNode
  titleSrOnly?: boolean
  left?: ReactNode
  right?: ReactNode
}

function hasSlotContent(value: ReactNode) {
  return (
    value !== null && value !== undefined && value !== false && value !== ''
  )
}

function SettingsPageHeader({
  title,
  description,
  titleSrOnly = false,
  left,
  right,
  className,
  ...props
}: SettingsPageHeaderProps) {
  const hasLeft = hasSlotContent(left)
  const hasRight = hasSlotContent(right)
  const hasLayout = hasLeft || hasRight
  const hasDescription = hasSlotContent(description)

  const heading = (
    <h1
      data-slot="settings-page-header-title"
      className={cn(
        'text-2xl font-semibold tracking-tight select-none',
        titleSrOnly && 'sr-only',
      )}
    >
      {title}
    </h1>
  )

  return (
    <header
      {...props}
      data-slot="settings-page-header"
      className={cn(
        '@container/settings-page-header flex flex-col gap-6',
        hasLayout ? 'mb-14' : 'mb-8',
        className,
      )}
    >
      {hasDescription ? (
        <div data-slot="settings-page-header-heading" className="space-y-1">
          {heading}
          <p
            data-slot="settings-page-header-description"
            className="text-sm text-muted-foreground"
          >
            {description}
          </p>
        </div>
      ) : (
        heading
      )}

      {hasLayout ? (
        <div
          data-slot="settings-page-header-layout"
          className={cn(
            'flex flex-col gap-6 @3xl/settings-page-header:flex-row @3xl/settings-page-header:items-center',
            hasLeft && hasRight && '@3xl/settings-page-header:justify-between',
            !hasLeft && hasRight && '@3xl/settings-page-header:justify-end',
          )}
        >
          {hasLeft ? (
            <div
              data-slot="settings-page-header-left-slot"
              className="min-w-0 flex-1"
            >
              {left}
            </div>
          ) : null}

          {hasRight ? (
            <div
              data-slot="settings-page-header-right-slot"
              className="flex min-w-0 max-w-full flex-wrap items-center gap-x-6 gap-y-3 @3xl/settings-page-header:justify-end"
            >
              {right}
            </div>
          ) : null}
        </div>
      ) : null}
    </header>
  )
}

export { SettingsPageHeader }
export type { SettingsPageHeaderProps }

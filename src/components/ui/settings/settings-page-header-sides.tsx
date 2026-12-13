import { cn } from '#/lib/utils'
import type { ComponentProps, ReactNode } from 'react'

function hasSlotContent(value: ReactNode) {
  return (
    value !== null &&
    value !== undefined &&
    typeof value !== 'boolean' &&
    value !== ''
  )
}

type SettingsPageHeaderLeftProps = Omit<ComponentProps<'div'>, 'children'> & {
  media?: ReactNode
  heading: ReactNode
  description?: ReactNode
  meta?: ReactNode
  mediaClassName?: string
  contentClassName?: string
  headingClassName?: string
  descriptionClassName?: string
  metaClassName?: string
}

function SettingsPageHeaderLeft({
  media,
  heading,
  description,
  meta,
  className,
  mediaClassName,
  contentClassName,
  headingClassName,
  descriptionClassName,
  metaClassName,
  ...props
}: SettingsPageHeaderLeftProps) {
  return (
    <div
      {...props}
      data-slot="settings-page-header-left"
      className={cn(
        'flex min-w-0 flex-wrap items-center gap-4 sm:gap-5',
        className,
      )}
    >
      {hasSlotContent(media) ? (
        <div
          data-slot="settings-page-header-left-media"
          className={cn('shrink-0', mediaClassName)}
        >
          {media}
        </div>
      ) : null}

      <div
        data-slot="settings-page-header-left-content"
        className={cn('min-w-0 space-y-1', contentClassName)}
      >
        <div
          data-slot="settings-page-header-left-heading"
          className={cn(
            'truncate text-xl font-semibold tracking-tight',
            headingClassName,
          )}
        >
          {heading}
        </div>

        {hasSlotContent(description) ? (
          <div
            data-slot="settings-page-header-left-description"
            className={cn(
              'truncate text-sm text-muted-foreground',
              descriptionClassName,
            )}
          >
            {description}
          </div>
        ) : null}

        {hasSlotContent(meta) ? (
          <div
            data-slot="settings-page-header-left-meta"
            className={cn('text-xs text-muted-foreground', metaClassName)}
          >
            {meta}
          </div>
        ) : null}
      </div>
    </div>
  )
}

type SettingsPageHeaderRightProps = ComponentProps<'div'> & {
  children: ReactNode
}

function SettingsPageHeaderRight({
  children,
  className,
  ...props
}: SettingsPageHeaderRightProps) {
  return (
    <div
      {...props}
      data-slot="settings-page-header-right"
      className={cn(
        'flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-3 @3xl/settings-page-header:w-auto @3xl/settings-page-header:gap-x-20',
        className,
      )}
    >
      {children}
    </div>
  )
}

type SettingsPageHeaderRightItemProps = Omit<
  ComponentProps<'div'>,
  'children'
> & {
  icon?: ReactNode
  title: ReactNode
  description?: ReactNode
  iconClassName?: string
  contentClassName?: string
  titleClassName?: string
  descriptionClassName?: string
}

function SettingsPageHeaderRightItem({
  icon,
  title,
  description,
  className,
  iconClassName,
  contentClassName,
  titleClassName,
  descriptionClassName,
  ...props
}: SettingsPageHeaderRightItemProps) {
  return (
    <div
      {...props}
      data-slot="settings-page-header-right-item"
      className={cn(
        'flex min-w-0 items-center gap-2 @3xl/settings-page-header:gap-3',
        className,
      )}
    >
      {hasSlotContent(icon) ? (
        <span
          data-slot="settings-page-header-right-item-icon"
          className={cn(
            'shrink-0 text-muted-foreground [&>svg]:size-4 @3xl/settings-page-header:[&>svg]:size-5',
            iconClassName,
          )}
        >
          {icon}
        </span>
      ) : null}

      <div
        data-slot="settings-page-header-right-item-content"
        className={cn(
          'min-w-0 space-y-0.5 @3xl/settings-page-header:space-y-1',
          contentClassName,
        )}
      >
        <div
          data-slot="settings-page-header-right-item-title"
          className={cn(
            'truncate text-sm font-medium @3xl/settings-page-header:text-base',
            titleClassName,
          )}
        >
          {title}
        </div>

        {hasSlotContent(description) ? (
          <div
            data-slot="settings-page-header-right-item-description"
            className={cn(
              'truncate text-xs text-muted-foreground @3xl/settings-page-header:text-sm',
              descriptionClassName,
            )}
          >
            {description}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export {
  SettingsPageHeaderLeft,
  SettingsPageHeaderRight,
  SettingsPageHeaderRightItem,
}
export type {
  SettingsPageHeaderLeftProps,
  SettingsPageHeaderRightProps,
  SettingsPageHeaderRightItemProps,
}

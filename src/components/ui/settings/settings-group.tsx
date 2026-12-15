import { useId } from 'react'
import { cn } from '#/lib/utils'
import type { ComponentProps, ReactNode } from 'react'

type SettingsGroupProps = Omit<
  ComponentProps<'section'>,
  'title' | 'children' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'
> & {
  title: ReactNode
  description?: ReactNode
  children: ReactNode
}

function SettingsGroup({
  title,
  description,
  children,
  className,
  ...props
}: SettingsGroupProps) {
  const headingId = useId()
  const descriptionId = useId()
  const hasDescription = description !== undefined && description !== null

  return (
    <section
      {...props}
      aria-labelledby={headingId}
      aria-describedby={hasDescription ? descriptionId : undefined}
      className={cn('space-y-3', className)}
    >
      <div className="space-y-1">
        <h2
          id={headingId}
          className="text-lg font-medium text-foreground select-none"
        >
          {title}
        </h2>
        {hasDescription ? (
          <p id={descriptionId} className="text-sm text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>

      <div className="space-y-3">{children}</div>
    </section>
  )
}

export { SettingsGroup }
export type { SettingsGroupProps }

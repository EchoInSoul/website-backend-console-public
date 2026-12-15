import { ChevronRight } from 'lucide-react'
import { createContext, useContext } from 'react'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#/components/ui/collapsible'
import { Card } from '#/components/ui/card'
import { cn } from '#/lib/utils'
import { useSettingsCollapsible } from './use-settings-collapsible'
import type {
  ComponentProps,
  FocusEvent,
  HTMLAttributes,
  RefObject,
  ReactNode,
} from 'react'

const SettingsCardModeContext = createContext(false)
const SettingsCardTriggerRefContext =
  createContext<RefObject<HTMLButtonElement | null> | null>(null)
const SettingsCardFocusContext = createContext<
  ((event: FocusEvent<HTMLDivElement>) => void) | null
>(null)

type SettingsCardBaseProps = Omit<ComponentProps<typeof Card>, 'children'> & {
  children: ReactNode
}

type StaticSettingsCardProps = SettingsCardBaseProps & {
  collapsible?: false
  open?: never
  defaultOpen?: never
  onOpenChange?: never
  disabled?: never
}

type ControlledSettingsCardProps = {
  open: boolean
  defaultOpen?: never
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
}

type UncontrolledSettingsCardProps = {
  open?: never
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
}

type CollapsibleSettingsCardProps = SettingsCardBaseProps & {
  collapsible: true
} & (ControlledSettingsCardProps | UncontrolledSettingsCardProps)

type SettingsCardProps = StaticSettingsCardProps | CollapsibleSettingsCardProps

type SettingsCardHeaderProps = ComponentProps<'div'> & {
  children: ReactNode
}

type SettingsCardMediaProps = ComponentProps<'span'> & {
  children: ReactNode
}

type SettingsCardHeadingProps = Omit<
  HTMLAttributes<HTMLHeadingElement>,
  'children'
> & {
  level?: 2 | 3 | 4 | 5 | 6
  children: ReactNode
}

type SettingsCardTitleProps = ComponentProps<'span'> & {
  children: ReactNode
}

type SettingsCardDescriptionProps = ComponentProps<'span'> & {
  children: ReactNode
}

type SettingsCardTriggerProps = Omit<
  ComponentProps<'button'>,
  'type' | 'children'
> & {
  showChevron?: boolean
  children: ReactNode
}

type SettingsCardTriggerContentProps = ComponentProps<'span'> & {
  children: ReactNode
}

type SettingsCardActionProps = ComponentProps<'div'> & {
  children: ReactNode
}

type SettingsCardContentProps = ComponentProps<'div'> & {
  children: ReactNode
}

function SettingsCard({
  children,
  className,
  collapsible = false,
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  ...cardProps
}: SettingsCardProps) {
  const {
    open: isOpen,
    onOpenChange: handleOpenChange,
    triggerRef,
    onContentFocusCapture,
  } = useSettingsCollapsible({
    componentName: 'SettingsCard',
    enabled: collapsible,
    open,
    defaultOpen,
    onOpenChange,
  })

  const card = (
    <Card
      {...cardProps}
      className={cn(
        'gap-0 overflow-hidden rounded-md border-border p-0 shadow-xs',
        className,
      )}
    >
      <SettingsCardModeContext.Provider value={collapsible}>
        <SettingsCardTriggerRefContext.Provider value={triggerRef}>
          <SettingsCardFocusContext.Provider value={onContentFocusCapture}>
            {children}
          </SettingsCardFocusContext.Provider>
        </SettingsCardTriggerRefContext.Provider>
      </SettingsCardModeContext.Provider>
    </Card>
  )

  if (!collapsible) {
    return card
  }

  return (
    <Collapsible
      asChild
      open={isOpen}
      onOpenChange={handleOpenChange}
      disabled={disabled}
    >
      {card}
    </Collapsible>
  )
}

function SettingsCardHeader({ className, ...props }: SettingsCardHeaderProps) {
  return (
    <div
      data-slot="settings-card-header"
      className={cn(
        'flex flex-wrap items-center gap-4 border-b border-border px-5 py-4 last:border-b-0',
        className,
      )}
      {...props}
    />
  )
}

function SettingsCardMedia({ className, ...props }: SettingsCardMediaProps) {
  return (
    <span
      data-slot="settings-card-media"
      className={cn(
        'flex size-8 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-6 [&_svg]:text-muted-foreground',
        className,
      )}
      {...props}
    />
  )
}

const headingTags = {
  2: 'h2',
  3: 'h3',
  4: 'h4',
  5: 'h5',
  6: 'h6',
} as const

function SettingsCardHeading({
  level = 3,
  className,
  ...props
}: SettingsCardHeadingProps) {
  const HeadingTag = headingTags[level]

  return (
    <HeadingTag
      data-slot="settings-card-heading"
      className={cn('flex min-w-0 flex-1 flex-col gap-1', className)}
      {...props}
    />
  )
}

function SettingsCardTitle({ className, ...props }: SettingsCardTitleProps) {
  return (
    <span
      data-slot="settings-card-title"
      className={cn('text-base font-normal leading-6 select-none', className)}
      {...props}
    />
  )
}

function SettingsCardDescription({
  className,
  ...props
}: SettingsCardDescriptionProps) {
  return (
    <span
      data-slot="settings-card-description"
      className={cn('text-xs leading-4 text-muted-foreground', className)}
      {...props}
    />
  )
}

function SettingsCardTrigger({
  className,
  children,
  showChevron = true,
  ...props
}: SettingsCardTriggerProps) {
  const isCollapsible = useContext(SettingsCardModeContext)
  const triggerRef = useContext(SettingsCardTriggerRefContext)

  if (!isCollapsible) {
    throw new Error(
      'SettingsCardTrigger must be used inside a collapsible SettingsCard.',
    )
  }

  return (
    <CollapsibleTrigger
      {...props}
      ref={triggerRef}
      type="button"
      className={cn(
        'group flex w-full min-w-0 items-center gap-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        className,
      )}
    >
      {children}
      {showChevron ? (
        <ChevronRight
          aria-hidden="true"
          data-slot="settings-card-trigger-chevron"
          className="size-5 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-90 motion-reduce:transition-none"
        />
      ) : null}
    </CollapsibleTrigger>
  )
}

function SettingsCardTriggerContent({
  className,
  ...props
}: SettingsCardTriggerContentProps) {
  return (
    <span
      data-slot="settings-card-trigger-content"
      className={cn('flex min-w-0 flex-1 flex-col gap-1', className)}
      {...props}
    />
  )
}

function SettingsCardAction({ className, ...props }: SettingsCardActionProps) {
  return (
    <div
      data-slot="settings-card-action"
      className={cn('shrink-0', className)}
      {...props}
    />
  )
}

function SettingsCardContent({
  className,
  onFocusCapture,
  ...props
}: SettingsCardContentProps) {
  const onCardContentFocusCapture = useContext(SettingsCardFocusContext)

  const handleFocusCapture = (event: FocusEvent<HTMLDivElement>) => {
    onCardContentFocusCapture?.(event)
    onFocusCapture?.(event)
  }

  const content = (
    <div
      data-slot="settings-card-content"
      className={cn(
        '[&>[data-slot="settings-row"]+[data-slot="settings-row"]]:border-t [&>[data-slot="settings-row"]+[data-slot="settings-row"]]:border-border',
        className,
      )}
      onFocusCapture={handleFocusCapture}
      {...props}
    />
  )

  const isCollapsible = useContext(SettingsCardModeContext)

  if (!isCollapsible) {
    return content
  }

  return <CollapsibleContent asChild>{content}</CollapsibleContent>
}

export {
  SettingsCard,
  SettingsCardHeader,
  SettingsCardMedia,
  SettingsCardHeading,
  SettingsCardTitle,
  SettingsCardDescription,
  SettingsCardTrigger,
  SettingsCardTriggerContent,
  SettingsCardAction,
  SettingsCardContent,
}
export type {
  SettingsCardProps,
  SettingsCardHeaderProps,
  SettingsCardMediaProps,
  SettingsCardHeadingProps,
  SettingsCardTitleProps,
  SettingsCardDescriptionProps,
  SettingsCardTriggerProps,
  SettingsCardTriggerContentProps,
  SettingsCardActionProps,
  SettingsCardContentProps,
}

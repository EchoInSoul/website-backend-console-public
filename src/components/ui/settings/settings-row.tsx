import { ChevronDown } from 'lucide-react'
import {
  Children,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useId,
} from 'react'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#/components/ui/collapsible'
import { cn } from '#/lib/utils'
import { useSettingsCollapsible } from './use-settings-collapsible'
import type { ComponentProps, ElementType, ReactNode } from 'react'

const SettingsRowCollapsibleContext = createContext(false)
const INTERACTIVE_DESCENDANT_SELECTOR = [
  'a[href]',
  'area[href]',
  'audio[controls]',
  'button',
  'iframe',
  'input',
  'select',
  'summary',
  'textarea',
  'video[controls]',
  '[contenteditable="true"]',
  '[role="button"]',
  '[role="checkbox"]',
  '[role="combobox"]',
  '[role="gridcell"]',
  '[role="link"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
  '[role="listbox"]',
  '[role="option"]',
  '[role="radio"]',
  '[role="searchbox"]',
  '[role="slider"]',
  '[role="spinbutton"]',
  '[role="switch"]',
  '[role="tab"]',
  '[role="textbox"]',
  '[role="treeitem"]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

type SettingsRowTextIds = {
  titleId: string
  descriptionId: string
}

const SettingsRowTextIdsContext = createContext<SettingsRowTextIds | null>(null)

function containsComponent(
  children: ReactNode,
  component: ElementType,
): boolean {
  return Children.toArray(children).some((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) {
      return false
    }

    return (
      child.type === component ||
      containsComponent(child.props.children, component)
    )
  })
}

type SettingsRowBaseProps = Omit<ComponentProps<'div'>, 'children'> & {
  /**
   * In collapsible mode, children render inside a native button. Use only
   * non-interactive media and text here; put controls in expandedContent.
   */
  children: ReactNode
}

type StaticSettingsRowProps = SettingsRowBaseProps & {
  collapsible?: false
  expandedContent?: never
  open?: never
  defaultOpen?: never
  onOpenChange?: never
  disabled?: never
}

type ControlledSettingsRowProps = {
  open: boolean
  defaultOpen?: never
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
}

type UncontrolledSettingsRowProps = {
  open?: never
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
}

type CollapsibleSettingsRowProps = SettingsRowBaseProps & {
  collapsible: true
  expandedContent: ReactNode
} & (ControlledSettingsRowProps | UncontrolledSettingsRowProps)

type SettingsRowProps = StaticSettingsRowProps | CollapsibleSettingsRowProps

type SettingsRowMediaProps = ComponentProps<'span'> & {
  children: ReactNode
}

type SettingsRowContentProps = ComponentProps<'span'> & {
  children: ReactNode
}

type SettingsRowTitleProps = ComponentProps<'span'> & {
  children: ReactNode
}

type SettingsRowDescriptionProps = ComponentProps<'span'> & {
  children: ReactNode
}

type SettingsRowActionsProps = ComponentProps<'div'> & {
  children: ReactNode
}

function SettingsRow(props: SettingsRowProps) {
  if (props.collapsible) {
    return <CollapsibleSettingsRow {...props} />
  }

  const { className, children, ...rowProps } = props
  const hasMedia = containsComponent(children, SettingsRowMedia)

  return (
    <div
      data-slot="settings-row"
      className={cn(
        'flex min-h-[76px] flex-wrap items-center gap-4 px-5 py-4',
        'max-sm:grid max-sm:items-center max-sm:gap-x-4 max-sm:gap-y-1',
        hasMedia
          ? 'max-sm:grid-cols-[auto_minmax(0,1fr)_auto] max-sm:[--settings-row-content-col:2] max-sm:[--settings-row-actions-col:3]'
          : 'max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:[--settings-row-content-col:1] max-sm:[--settings-row-actions-col:2]',
        'max-sm:[&>[data-slot=settings-row-media]]:col-start-1 max-sm:[&>[data-slot=settings-row-media]]:row-span-2 max-sm:[&>[data-slot=settings-row-media]]:self-center',
        'max-sm:[&>[data-slot=settings-row-content]]:contents',
        'max-sm:[&>[data-slot=settings-row-content]>[data-slot=settings-row-title]]:col-start-[var(--settings-row-content-col)] max-sm:[&>[data-slot=settings-row-content]>[data-slot=settings-row-title]]:row-start-1',
        'max-sm:[&>[data-slot=settings-row-content]>[data-slot=settings-row-description]]:col-start-[var(--settings-row-content-col)] max-sm:[&>[data-slot=settings-row-content]>[data-slot=settings-row-description]]:row-start-2',
        'max-sm:[&>[data-slot=settings-row-actions]]:col-start-[var(--settings-row-actions-col)] max-sm:[&>[data-slot=settings-row-actions]]:row-start-1 max-sm:[&>[data-slot=settings-row-actions]]:w-auto max-sm:[&>[data-slot=settings-row-actions]]:shrink-0',
        className,
      )}
      {...rowProps}
    >
      {children}
    </div>
  )
}

function CollapsibleSettingsRow({
  className,
  children,
  collapsible,
  expandedContent,
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  ...rowProps
}: CollapsibleSettingsRowProps) {
  void collapsible

  const hasTitle = containsComponent(children, SettingsRowTitle)

  if (!hasTitle) {
    throw new Error(
      'A collapsible SettingsRow must contain a SettingsRowTitle for its accessible name.',
    )
  }

  const titleId = useId()
  const descriptionId = useId()
  const hasDescription = containsComponent(children, SettingsRowDescription)
  const {
    open: isOpen,
    onOpenChange: handleOpenChange,
    triggerRef,
    onContentFocusCapture,
  } = useSettingsCollapsible({
    componentName: 'SettingsRow',
    open,
    defaultOpen,
    onOpenChange,
  })

  const registerTrigger = useCallback(
    (node: HTMLButtonElement | null) => {
      triggerRef.current = node

      if (!node || !import.meta.env.DEV) {
        return
      }

      const interactiveDescendant = node.querySelector<HTMLElement>(
        INTERACTIVE_DESCENDANT_SELECTOR,
      )

      if (interactiveDescendant) {
        const role = interactiveDescendant.getAttribute('role')
        const elementName = interactiveDescendant.tagName.toLowerCase()

        throw new Error(
          `A collapsible SettingsRow trigger cannot contain interactive descendants (found ${elementName}${role ? `[role="${role}"]` : ''}). Move controls into expandedContent.`,
        )
      }
    },
    [triggerRef],
  )

  return (
    <Collapsible
      asChild
      open={isOpen}
      onOpenChange={handleOpenChange}
      disabled={disabled}
    >
      <div {...rowProps} data-slot="settings-row" className="flex flex-col">
        <CollapsibleTrigger asChild disabled={disabled}>
          <button
            ref={registerTrigger}
            type="button"
            data-slot="settings-row-trigger"
            aria-labelledby={titleId}
            aria-describedby={hasDescription ? descriptionId : undefined}
            className={cn(
              'group flex min-h-[76px] w-full min-w-0 flex-wrap items-center gap-4 px-5 py-4 text-left outline-none hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
              className,
            )}
          >
            <SettingsRowCollapsibleContext.Provider value>
              <SettingsRowTextIdsContext.Provider
                value={{ titleId, descriptionId }}
              >
                {children}
              </SettingsRowTextIdsContext.Provider>
            </SettingsRowCollapsibleContext.Provider>
            <ChevronDown
              aria-hidden="true"
              data-slot="settings-row-trigger-chevron"
              className="size-5 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none"
            />
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent
          data-slot="settings-row-expanded-content"
          className={cn(
            'border-t border-border [&>[data-slot="settings-row"]+[data-slot="settings-row"]]:border-t [&>[data-slot="settings-row"]+[data-slot="settings-row"]]:border-border',
          )}
          onFocusCapture={onContentFocusCapture}
        >
          {expandedContent}
        </CollapsibleContent>
      </div>
    </Collapsible>
  )
}

function SettingsRowMedia({ className, ...props }: SettingsRowMediaProps) {
  return (
    <span
      data-slot="settings-row-media"
      className={cn(
        'flex size-8 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-6 [&_svg]:text-muted-foreground',
        className,
      )}
      {...props}
    />
  )
}

function SettingsRowContent({ className, ...props }: SettingsRowContentProps) {
  return (
    <span
      data-slot="settings-row-content"
      className={cn('flex min-w-0 flex-1 flex-col gap-1', className)}
      {...props}
    />
  )
}

function SettingsRowTitle({ className, id, ...props }: SettingsRowTitleProps) {
  const textIds = useContext(SettingsRowTextIdsContext)

  return (
    <span
      id={textIds?.titleId ?? id}
      data-slot="settings-row-title"
      className={cn(
        'text-base leading-6 text-foreground select-none',
        className,
      )}
      {...props}
    />
  )
}

function SettingsRowDescription({
  className,
  id,
  ...props
}: SettingsRowDescriptionProps) {
  const textIds = useContext(SettingsRowTextIdsContext)

  return (
    <span
      id={textIds?.descriptionId ?? id}
      data-slot="settings-row-description"
      className={cn('text-xs leading-4 text-muted-foreground', className)}
      {...props}
    />
  )
}

function SettingsRowActions({ className, ...props }: SettingsRowActionsProps) {
  const isInsideCollapsibleTrigger = useContext(SettingsRowCollapsibleContext)

  if (isInsideCollapsibleTrigger) {
    throw new Error(
      'SettingsRowActions cannot be used inside a collapsible SettingsRow trigger. The trigger is the entire row and must not contain interactive controls.',
    )
  }

  return (
    <div
      data-slot="settings-row-actions"
      className={cn(
        'flex w-full items-center gap-3 sm:ml-auto sm:w-auto sm:shrink-0',
        className,
      )}
      {...props}
    />
  )
}

export {
  SettingsRow,
  SettingsRowMedia,
  SettingsRowContent,
  SettingsRowTitle,
  SettingsRowDescription,
  SettingsRowActions,
}
export type {
  SettingsRowProps,
  SettingsRowMediaProps,
  SettingsRowContentProps,
  SettingsRowTitleProps,
  SettingsRowDescriptionProps,
  SettingsRowActionsProps,
}

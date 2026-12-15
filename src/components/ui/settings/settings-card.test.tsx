import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  SettingsCard,
  SettingsCardAction,
  SettingsCardContent,
  SettingsCardDescription,
  SettingsCardHeader,
  SettingsCardHeading,
  SettingsCardMedia,
  SettingsCardTitle,
  SettingsCardTrigger,
  SettingsCardTriggerContent,
} from './settings-card'

function CollapsibleCard({
  defaultOpen = true,
  disabled,
  onOpenChange,
}: {
  defaultOpen?: boolean
  disabled?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  return (
    <SettingsCard
      collapsible
      defaultOpen={defaultOpen}
      disabled={disabled}
      onOpenChange={onOpenChange}
    >
      <SettingsCardHeader>
        <SettingsCardHeading>
          <SettingsCardTrigger>
            <SettingsCardMedia>
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M3 12h18" />
              </svg>
            </SettingsCardMedia>
            <SettingsCardTriggerContent>
              <SettingsCardTitle>Sound output</SettingsCardTitle>
              <SettingsCardDescription>
                Choose where sound plays.
              </SettingsCardDescription>
            </SettingsCardTriggerContent>
          </SettingsCardTrigger>
        </SettingsCardHeading>
        <SettingsCardAction>
          <span>Speakers</span>
        </SettingsCardAction>
      </SettingsCardHeader>
      <SettingsCardContent>
        <input aria-label="Device name" />
      </SettingsCardContent>
    </SettingsCard>
  )
}

afterEach(() => cleanup())

describe('SettingsCard', () => {
  it('renders a static card with its content visible', () => {
    render(
      <SettingsCard>
        <SettingsCardHeader>
          <SettingsCardHeading>
            <SettingsCardTitle>Profile</SettingsCardTitle>
            <SettingsCardDescription>
              Basic account information
            </SettingsCardDescription>
          </SettingsCardHeading>
        </SettingsCardHeader>
        <SettingsCardContent>
          <div>Profile fields</div>
        </SettingsCardContent>
      </SettingsCard>,
    )

    expect(
      screen.getByRole('heading', {
        level: 3,
        name: /Profile.*Basic account information/,
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Profile fields')).toBeInTheDocument()
    expect(
      document.querySelector('[data-slot="settings-card-title"]'),
    ).toHaveClass('select-none')
    expect(
      document.querySelector('[data-slot="settings-card-description"]'),
    ).not.toHaveClass('select-none')
  })

  it('renders the heading level selected by the caller', () => {
    render(
      <>
        <SettingsCardHeading>Default card heading</SettingsCardHeading>
        <SettingsCardHeading level={2}>
          Top-level card heading
        </SettingsCardHeading>
      </>,
    )

    expect(
      screen.getByRole('heading', {
        level: 3,
        name: 'Default card heading',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Top-level card heading',
      }),
    ).toBeInTheDocument()
  })

  it('unmounts collapsible content when closed and mounts it when opened', async () => {
    const user = userEvent.setup()
    render(<CollapsibleCard defaultOpen={false} />)

    const trigger = screen.getByRole('button', {
      name: /Sound output/,
    })

    expect(
      screen.queryByRole('textbox', { name: 'Device name' }),
    ).not.toBeInTheDocument()

    await user.click(trigger)
    expect(
      screen.getByRole('textbox', { name: 'Device name' }),
    ).toBeInTheDocument()

    await user.click(trigger)
    expect(
      screen.queryByRole('textbox', { name: 'Device name' }),
    ).not.toBeInTheDocument()
  })

  it('supports Enter and Space keyboard activation', async () => {
    const user = userEvent.setup()
    render(<CollapsibleCard defaultOpen={false} />)

    const trigger = screen.getByRole('button', { name: /Sound output/ })
    trigger.focus()

    await user.keyboard('{Enter}')
    expect(
      screen.getByRole('textbox', { name: 'Device name' }),
    ).toBeInTheDocument()

    await user.keyboard(' ')
    expect(
      screen.queryByRole('textbox', { name: 'Device name' }),
    ).not.toBeInTheDocument()
  })

  it('does not toggle when disabled', async () => {
    const user = userEvent.setup()
    render(<CollapsibleCard defaultOpen={false} disabled />)

    const trigger = screen.getByRole('button', { name: /Sound output/ })
    expect(trigger).toBeDisabled()

    await user.click(trigger)
    expect(
      screen.queryByRole('textbox', { name: 'Device name' }),
    ).not.toBeInTheDocument()
  })

  it('supports controlled state and notifies the caller', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    function ControlledCard({ open }: { open: boolean }) {
      return (
        <SettingsCard collapsible open={open} onOpenChange={onOpenChange}>
          <SettingsCardHeader>
            <SettingsCardHeading>
              <SettingsCardTrigger>
                <SettingsCardTriggerContent>
                  <SettingsCardTitle>Controlled card</SettingsCardTitle>
                </SettingsCardTriggerContent>
              </SettingsCardTrigger>
            </SettingsCardHeading>
          </SettingsCardHeader>
          <SettingsCardContent>
            <input aria-label="Controlled field" />
          </SettingsCardContent>
        </SettingsCard>
      )
    }

    const { rerender } = render(<ControlledCard open />)
    const trigger = screen.getByRole('button', { name: 'Controlled card' })

    await user.click(trigger)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(
      screen.getByRole('textbox', { name: 'Controlled field' }),
    ).toBeInTheDocument()

    rerender(<ControlledCard open={false} />)
    expect(
      screen.queryByRole('textbox', { name: 'Controlled field' }),
    ).not.toBeInTheDocument()
  })

  it('returns focus to the trigger when controlled closing removes the focused content', async () => {
    function ControlledCard({ open }: { open: boolean }) {
      return (
        <SettingsCard collapsible open={open}>
          <SettingsCardHeader>
            <SettingsCardHeading>
              <SettingsCardTrigger>
                <SettingsCardTriggerContent>
                  <SettingsCardTitle>Focus management</SettingsCardTitle>
                </SettingsCardTriggerContent>
              </SettingsCardTrigger>
            </SettingsCardHeading>
          </SettingsCardHeader>
          <SettingsCardContent>
            <button type="button">Focused content action</button>
          </SettingsCardContent>
        </SettingsCard>
      )
    }

    const { rerender } = render(<ControlledCard open />)
    const trigger = screen.getByRole('button', { name: 'Focus management' })
    const contentButton = screen.getByRole('button', {
      name: 'Focused content action',
    })

    contentButton.focus()
    expect(contentButton).toHaveFocus()

    rerender(<ControlledCard open={false} />)
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('keeps the header action outside the trigger and marks the chevron decorative', () => {
    render(<CollapsibleCard />)

    const trigger = screen.getByRole('button', { name: /Sound output/ })
    const action = screen.getByText('Speakers')
    const chevron = trigger.querySelector(
      '[data-slot="settings-card-trigger-chevron"]',
    )

    expect(trigger).not.toContainElement(action)
    expect(action).not.toContainElement(trigger)
    expect(chevron).toHaveAttribute('aria-hidden', 'true')
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(trigger).toHaveAttribute('data-state', 'open')
  })

  it('uses a button trigger that does not submit an enclosing form', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn((event: React.FormEvent<HTMLFormElement>) =>
      event.preventDefault(),
    )
    render(
      <form onSubmit={onSubmit}>
        <CollapsibleCard />
      </form>,
    )

    const trigger = screen.getByRole('button', { name: /Sound output/ })
    expect(trigger).toHaveAttribute('type', 'button')

    await user.click(trigger)
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

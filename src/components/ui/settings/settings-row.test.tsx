import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  SettingsRow,
  SettingsRowActions,
  SettingsRowContent,
  SettingsRowDescription,
  SettingsRowMedia,
  SettingsRowTitle,
} from './settings-row'

afterEach(() => cleanup())

type CollapsibleRowOverrides =
  | {
      open: boolean
      defaultOpen?: never
      onOpenChange?: (open: boolean) => void
      disabled?: boolean
    }
  | {
      open?: never
      defaultOpen?: boolean
      onOpenChange?: (open: boolean) => void
      disabled?: boolean
    }

function CollapsibleRow(props: CollapsibleRowOverrides = {}) {
  return (
    <SettingsRow
      collapsible
      expandedContent={
        <SettingsRow>
          <SettingsRowContent>
            <SettingsRowTitle>Remember display position</SettingsRowTitle>
          </SettingsRowContent>
        </SettingsRow>
      }
      {...props}
    >
      <SettingsRowMedia>
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M3 12h18" />
        </svg>
      </SettingsRowMedia>
      <SettingsRowContent>
        <SettingsRowTitle>Multiple displays</SettingsRowTitle>
        <SettingsRowDescription>
          Choose how displays are arranged.
        </SettingsRowDescription>
      </SettingsRowContent>
    </SettingsRow>
  )
}

describe('SettingsRow', () => {
  it('renders the media, title, description, and arbitrary actions', () => {
    render(
      <SettingsRow>
        <SettingsRowMedia>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M3 12h18" />
          </svg>
        </SettingsRowMedia>
        <SettingsRowContent>
          <SettingsRowTitle>Mail notifications</SettingsRowTitle>
          <SettingsRowDescription>
            Receive important account updates.
          </SettingsRowDescription>
        </SettingsRowContent>
        <SettingsRowActions>
          <button type="button">Manage</button>
        </SettingsRowActions>
      </SettingsRow>,
    )

    expect(screen.getByText('Mail notifications')).toBeInTheDocument()
    expect(
      screen.getByText('Receive important account updates.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Manage' })).toBeInTheDocument()
    expect(
      screen
        .getByText('Mail notifications')
        .closest('[data-slot="settings-row-content"]')?.tagName,
    ).toBe('SPAN')
    expect(
      screen
        .getByText('Mail notifications')
        .closest('[data-slot="settings-row"]'),
    ).toHaveAttribute('data-slot', 'settings-row')
    expect(
      document.querySelector('[data-slot="settings-row-title"]'),
    ).toHaveClass('select-none')
    expect(
      document.querySelector('[data-slot="settings-row-description"]'),
    ).not.toHaveClass('select-none')
  })

  it('does not hide meaningful media content automatically', () => {
    render(
      <SettingsRow>
        <SettingsRowMedia>
          <span>New</span>
        </SettingsRowMedia>
        <SettingsRowContent>
          <SettingsRowTitle>Release channel</SettingsRowTitle>
        </SettingsRowContent>
      </SettingsRow>,
    )

    expect(
      screen.getByText('New').closest('[data-slot="settings-row-media"]'),
    ).not.toHaveAttribute('aria-hidden')
  })

  it('links non-text controls to the visible row title and description', () => {
    render(
      <SettingsRow>
        <SettingsRowContent>
          <SettingsRowTitle id="digest-title">Weekly digest</SettingsRowTitle>
          <SettingsRowDescription id="digest-description">
            Receive a weekly summary by email.
          </SettingsRowDescription>
        </SettingsRowContent>
        <SettingsRowActions>
          <button
            type="button"
            role="switch"
            aria-checked="true"
            aria-labelledby="digest-title"
            aria-describedby="digest-description"
          />
        </SettingsRowActions>
      </SettingsRow>,
    )

    const control = screen.getByRole('switch', { name: 'Weekly digest' })
    expect(control).toHaveAccessibleDescription(
      'Receive a weekly summary by email.',
    )
  })

  it('uses a real label association for text fields', () => {
    render(
      <SettingsRow>
        <SettingsRowContent>
          <label htmlFor="display-name">Display name</label>
          <SettingsRowDescription id="display-name-help">
            This name is visible on your profile.
          </SettingsRowDescription>
        </SettingsRowContent>
        <SettingsRowActions>
          <input id="display-name" aria-describedby="display-name-help" />
        </SettingsRowActions>
      </SettingsRow>,
    )

    const input = screen.getByRole('textbox', { name: 'Display name' })
    expect(input).toHaveAccessibleDescription(
      'This name is visible on your profile.',
    )
  })

  it('allows rows without media or actions', () => {
    render(
      <SettingsRow>
        <SettingsRowContent>
          <SettingsRowTitle>Username</SettingsRowTitle>
        </SettingsRowContent>
      </SettingsRow>,
    )

    expect(screen.getByText('Username')).toBeInTheDocument()
  })

  it('forwards native attributes and className', () => {
    render(
      <SettingsRow className="custom-row" data-testid="settings-row-test">
        <SettingsRowContent>
          <SettingsRowTitle>Language</SettingsRowTitle>
        </SettingsRowContent>
      </SettingsRow>,
    )

    expect(screen.getByTestId('settings-row-test')).toHaveClass('custom-row')
  })

  it('renders a native full-row trigger and unmounts its expanded content when closed', async () => {
    const user = userEvent.setup()
    render(<CollapsibleRow />)

    const trigger = screen.getByRole('button', {
      name: 'Multiple displays',
    })

    expect(trigger).toHaveAccessibleDescription(
      'Choose how displays are arranged.',
    )
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(
      trigger.querySelector('[data-slot="settings-row-trigger-chevron"]'),
    ).toBeInTheDocument()
    expect(trigger.querySelector('div')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Remember display position'),
    ).not.toBeInTheDocument()

    await user.click(screen.getByText('Multiple displays'))

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Remember display position')).toBeInTheDocument()
  })

  it('starts expanded when defaultOpen is true', () => {
    render(<CollapsibleRow defaultOpen />)

    const trigger = screen.getByRole('button', { name: 'Multiple displays' })

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Remember display position')).toBeInTheDocument()
  })

  it('requires a SettingsRowTitle for a collapsible row accessible name', () => {
    expect(() =>
      render(
        <SettingsRow
          collapsible
          expandedContent={<span>Expanded content</span>}
        >
          <SettingsRowContent>
            <SettingsRowDescription>
              A description without a title.
            </SettingsRowDescription>
          </SettingsRowContent>
        </SettingsRow>,
      ),
    ).toThrow(/must contain a SettingsRowTitle/)
  })

  it('supports keyboard activation with Enter and Space', async () => {
    const user = userEvent.setup()
    render(<CollapsibleRow />)

    const trigger = screen.getByRole('button', { name: /Multiple displays/ })
    trigger.focus()

    await user.keyboard('{Enter}')
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    await user.keyboard(' ')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('supports controlled open state and reports changes', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const { rerender } = render(
      <CollapsibleRow open={false} onOpenChange={onOpenChange} />,
    )

    const trigger = screen.getByRole('button', { name: /Multiple displays/ })
    await user.click(trigger)

    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    rerender(<CollapsibleRow open onOpenChange={onOpenChange} />)

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Remember display position')).toBeInTheDocument()
  })

  it('does not toggle when disabled', async () => {
    const user = userEvent.setup()
    render(<CollapsibleRow disabled />)

    const trigger = screen.getByRole('button', { name: /Multiple displays/ })
    expect(trigger).toBeDisabled()

    await user.click(trigger)

    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('restores focus to the parent trigger when controlled content closes', async () => {
    const { rerender } = render(
      <SettingsRow
        collapsible
        open
        onOpenChange={() => {}}
        expandedContent={<button type="button">Focusable child</button>}
      >
        <SettingsRowContent>
          <SettingsRowTitle>Advanced options</SettingsRowTitle>
        </SettingsRowContent>
      </SettingsRow>,
    )

    const trigger = screen.getByRole('button', { name: 'Advanced options' })
    const child = screen.getByRole('button', { name: 'Focusable child' })
    child.focus()
    expect(child).toHaveFocus()

    rerender(
      <SettingsRow
        collapsible
        open={false}
        onOpenChange={() => {}}
        expandedContent={<button type="button">Focusable child</button>}
      >
        <SettingsRowContent>
          <SettingsRowTitle>Advanced options</SettingsRowTitle>
        </SettingsRowContent>
      </SettingsRow>,
    )

    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('rejects SettingsRowActions inside a collapsible trigger', () => {
    expect(() =>
      render(
        <SettingsRow
          collapsible
          expandedContent={<span>Expanded content</span>}
        >
          <SettingsRowContent>
            <SettingsRowTitle>Advanced options</SettingsRowTitle>
          </SettingsRowContent>
          <SettingsRowActions>
            <button type="button">Manage</button>
          </SettingsRowActions>
        </SettingsRow>,
      ),
    ).toThrow(/must not contain interactive controls/)
  })

  it('rejects native interactive descendants inside a collapsible trigger', () => {
    expect(() =>
      render(
        <SettingsRow
          collapsible
          expandedContent={<span>Expanded content</span>}
        >
          <SettingsRowContent>
            <SettingsRowTitle>Advanced options</SettingsRowTitle>
          </SettingsRowContent>
          <input aria-label="Invalid nested input" />
        </SettingsRow>,
      ),
    ).toThrow(/cannot contain interactive descendants/)
  })

  it('rejects interactive descendants rendered by custom controls', () => {
    function CustomSwitch() {
      return (
        <span role="switch" tabIndex={0} aria-label="Invalid nested switch" />
      )
    }

    expect(() =>
      render(
        <SettingsRow
          collapsible
          expandedContent={<span>Expanded content</span>}
        >
          <SettingsRowContent>
            <SettingsRowTitle>Advanced options</SettingsRowTitle>
          </SettingsRowContent>
          <CustomSwitch />
        </SettingsRow>,
      ),
    ).toThrow(/cannot contain interactive descendants/)
  })
})

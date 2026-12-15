import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SettingsGroup } from './settings-group'

afterEach(() => cleanup())

describe('SettingsGroup', () => {
  it('exposes its visible title as the region name', () => {
    render(
      <SettingsGroup
        title="Personal settings"
        description="Manage your profile"
      >
        <div>Settings content</div>
      </SettingsGroup>,
    )

    const region = screen.getByRole('region', {
      name: 'Personal settings',
    })

    expect(region).toHaveAttribute('aria-labelledby')
    expect(region).toHaveAttribute('aria-describedby')
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Personal settings',
      }),
    ).toHaveClass('font-medium', 'select-none')
    expect(screen.getByText('Settings content')).toBeInTheDocument()
  })

  it('does not add a description relationship when no description is provided', () => {
    render(
      <SettingsGroup title="Security">
        <div>Security content</div>
      </SettingsGroup>,
    )

    expect(
      screen.getByRole('region', { name: 'Security' }),
    ).not.toHaveAttribute('aria-describedby')
  })

  it('forwards section attributes and merges className', () => {
    render(
      <SettingsGroup
        title="Appearance"
        className="custom-group"
        data-testid="group"
      >
        <div>Appearance content</div>
      </SettingsGroup>,
    )

    expect(screen.getByTestId('group')).toHaveClass('custom-group')
  })
})

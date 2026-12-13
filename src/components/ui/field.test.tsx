import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Input } from './input'
import { Label } from './label'
import { Field, FieldDescription, FieldError, FieldGroup } from './field'

afterEach(() => cleanup())

describe('Field components', () => {
  it('renders independently of React Hook Form and preserves explicit label relationships', () => {
    render(
      <Field>
        <Label htmlFor="display-name">Display name</Label>
        <Input id="display-name" />
        <FieldDescription>Shown on your public profile.</FieldDescription>
      </Field>,
    )

    expect(screen.getByLabelText('Display name')).toBeInTheDocument()
    expect(
      screen.getByText('Shown on your public profile.'),
    ).toBeInTheDocument()
  })

  it('renders an explicitly associated field error', () => {
    render(
      <Field>
        <Label htmlFor="email">Email</Label>
        <Input id="email" aria-invalid="true" aria-describedby="email-error" />
        <FieldError id="email-error">Enter a valid email address.</FieldError>
      </Field>,
    )

    expect(screen.getByLabelText('Email')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(screen.getByLabelText('Email')).toHaveAttribute(
      'aria-describedby',
      'email-error',
    )
    expect(screen.getByText('Enter a valid email address.')).toHaveAttribute(
      'id',
      'email-error',
    )
  })

  it('forwards native attributes and merges custom classes', () => {
    render(
      <Field data-testid="field" className="custom-field">
        <FieldDescription
          data-testid="description"
          className="custom-description"
        >
          Help text
        </FieldDescription>
      </Field>,
    )

    expect(screen.getByTestId('field')).toHaveClass('custom-field')
    expect(screen.getByTestId('description')).toHaveClass('custom-description')
  })

  it('groups fields without adding form state or semantics', () => {
    render(
      <FieldGroup data-testid="field-group">
        <Field>First field</Field>
        <Field>Second field</Field>
      </FieldGroup>,
    )

    expect(screen.getByTestId('field-group')).toHaveAttribute(
      'data-slot',
      'field-group',
    )
    expect(screen.getByText('First field')).toBeInTheDocument()
    expect(screen.getByText('Second field')).toBeInTheDocument()
  })
})

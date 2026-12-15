import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SettingsPageHeader } from './settings-page-header'

afterEach(() => cleanup())

function getSlot(container: HTMLElement, slot: string) {
  return container.querySelector(`[data-slot="${slot}"]`)
}

describe('SettingsPageHeader', () => {
  it('renders the title, left, and right in the expected order', () => {
    const { container } = render(
      <SettingsPageHeader
        title="个人资料"
        left={<span>主体信息</span>}
        right={<span>辅助信息</span>}
      />,
    )

    const header = container.querySelector('header')
    const title = getSlot(container, 'settings-page-header-title')
    const layout = getSlot(container, 'settings-page-header-layout')
    const left = getSlot(container, 'settings-page-header-left-slot')
    const right = getSlot(container, 'settings-page-header-right-slot')

    expect(header).not.toBeNull()
    expect(header).toHaveAttribute('data-slot', 'settings-page-header')
    expect(title).not.toBeNull()
    expect(layout).not.toBeNull()
    expect(left).not.toBeNull()
    expect(right).not.toBeNull()
    expect(
      screen.getByRole('heading', { level: 1, name: '个人资料' }),
    ).toHaveTextContent('个人资料')
    expect(screen.getByText('主体信息')).toBeInTheDocument()
    expect(screen.getByText('辅助信息')).toBeInTheDocument()

    expect(header?.firstElementChild).toBe(title)
    expect(header?.lastElementChild).toBe(layout)
    expect(layout?.firstElementChild).toBe(left)
    expect(layout?.lastElementChild).toBe(right)
    expect(left?.contains(right)).toBe(false)
    expect(right?.contains(left)).toBe(false)
  })

  it('renders only the title when both slots are empty', () => {
    const { container } = render(
      <SettingsPageHeader title="安全" left={null} />,
    )

    expect(screen.getByRole('heading', { level: 1, name: '安全' })).toHaveClass(
      'select-none',
    )
    expect(
      getSlot(container, 'settings-page-header-layout'),
    ).not.toBeInTheDocument()
    expect(container.querySelector('header')?.children).toHaveLength(1)
  })

  it('renders the description with the title and uses the compact bottom spacing when there are no slots', () => {
    const { container } = render(
      <SettingsPageHeader
        title="会话管理"
        description="查看并管理已登录此账户的设备。"
      />,
    )

    const header = container.querySelector('header')
    const description = getSlot(container, 'settings-page-header-description')

    expect(header).toHaveClass('mb-8')
    expect(
      getSlot(container, 'settings-page-header-heading')?.children,
    ).toHaveLength(2)
    expect(description).toBeInTheDocument()
    expect(description).toHaveTextContent('查看并管理已登录此账户的设备。')
    expect(description).toHaveClass('text-sm', 'text-muted-foreground')
  })

  it('uses the large bottom spacing and renders only the slots that have content', () => {
    const { container, rerender } = render(
      <SettingsPageHeader
        title="个人资料"
        left={<span>主体信息</span>}
        right={<span>辅助信息</span>}
      />,
    )

    expect(container.querySelector('header')).toHaveClass('mb-14')

    rerender(
      <SettingsPageHeader title="个人资料" right={<span>辅助信息</span>} />,
    )

    expect(
      getSlot(container, 'settings-page-header-left-slot'),
    ).not.toBeInTheDocument()
    expect(
      getSlot(container, 'settings-page-header-right-slot'),
    ).toBeInTheDocument()
    expect(
      getSlot(container, 'settings-page-header-layout')?.children,
    ).toHaveLength(1)
  })

  it('visually hides the title when titleSrOnly is set', () => {
    render(
      <SettingsPageHeader
        title="个人资料"
        titleSrOnly
        left={<span>主体信息</span>}
      />,
    )

    expect(
      screen.getByRole('heading', { level: 1, name: '个人资料' }),
    ).toHaveClass('sr-only', 'select-none')
  })

  it('does not render an empty right container when right is omitted', () => {
    const { container } = render(
      <SettingsPageHeader title="安全" left={<span>安全信息</span>} />,
    )

    expect(
      getSlot(container, 'settings-page-header-right-slot'),
    ).not.toBeInTheDocument()
    expect(
      getSlot(container, 'settings-page-header-layout')?.children,
    ).toHaveLength(1)
  })

  it('treats false and empty string as absent right content', () => {
    const { container, rerender } = render(
      <SettingsPageHeader
        title="安全"
        left={<span>安全信息</span>}
        right={false}
      />,
    )

    expect(
      getSlot(container, 'settings-page-header-right-slot'),
    ).not.toBeInTheDocument()

    rerender(
      <SettingsPageHeader title="安全" left={<span>安全信息</span>} right="" />,
    )

    expect(
      getSlot(container, 'settings-page-header-right-slot'),
    ).not.toBeInTheDocument()
  })

  it('forwards header attributes and preserves slot content semantics', () => {
    render(
      <SettingsPageHeader
        title={<span>标题节点</span>}
        left={
          <div>
            <button type="button" aria-label="自定义操作">
              操作
            </button>
          </div>
        }
        right={
          <div>
            <a href="/help">帮助</a>
          </div>
        }
        id="page-header"
        className="custom-header"
        data-testid="settings-page-header"
        aria-label="页面概览"
      />,
    )

    const header = screen.getByTestId('settings-page-header')

    expect(header).toHaveAttribute('id', 'page-header')
    expect(header).toHaveClass('custom-header')
    expect(header).toHaveAttribute('aria-label', '页面概览')
    expect(
      screen.getByRole('heading', { level: 1, name: '标题节点' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '自定义操作' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '帮助' })).toBeInTheDocument()
  })

  it('does not add extra interactive or status semantics', () => {
    render(
      <SettingsPageHeader
        title="通知"
        left="主体内容"
        right={<span>辅助内容</span>}
      />,
    )

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('主体内容')).toBeVisible()
    expect(screen.getByText('辅助内容')).toBeVisible()
  })
})

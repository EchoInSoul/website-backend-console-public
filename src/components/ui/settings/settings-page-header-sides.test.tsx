import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SettingsPageHeader } from './settings-page-header'
import {
  SettingsPageHeaderRight,
  SettingsPageHeaderRightItem,
  SettingsPageHeaderLeft,
} from './settings-page-header-sides'

afterEach(() => cleanup())

function getSlot(container: HTMLElement, slot: string) {
  return container.querySelector<HTMLElement>('[data-slot="' + slot + '"]')
}

describe('SettingsPageHeaderLeft', () => {
  it('renders media and content slots with the default layout', () => {
    const { container } = render(
      <SettingsPageHeaderLeft
        media={<span>媒体内容</span>}
        heading="主体名称"
        description="主体描述"
        meta="补充身份"
        id="left-content"
        className="custom-left"
        headingClassName="uppercase"
      />,
    )

    const root = getSlot(container, 'settings-page-header-left')
    const media = getSlot(container, 'settings-page-header-left-media')
    const heading = getSlot(container, 'settings-page-header-left-heading')
    const description = getSlot(
      container,
      'settings-page-header-left-description',
    )
    const meta = getSlot(container, 'settings-page-header-left-meta')

    expect(root).toHaveAttribute('id', 'left-content')
    expect(root).toHaveClass(
      'custom-left',
      'flex',
      'min-w-0',
      'flex-wrap',
      'items-center',
    )
    expect(media).toHaveClass('shrink-0')
    expect(screen.getByText('媒体内容')).toBeInTheDocument()
    expect(heading).toHaveClass('truncate', 'uppercase')
    expect(description).toHaveClass('truncate', 'text-sm')
    expect(meta).toHaveClass('text-xs')
    expect(meta).not.toHaveClass('truncate')
  })

  it('omits empty optional slots but preserves a numeric zero', () => {
    const { container, rerender } = render(
      <SettingsPageHeaderLeft
        media={false}
        heading="主体名称"
        description={true}
        meta=""
      />,
    )

    expect(
      getSlot(container, 'settings-page-header-left-media'),
    ).not.toBeInTheDocument()
    expect(
      getSlot(container, 'settings-page-header-left-description'),
    ).not.toBeInTheDocument()
    expect(
      getSlot(container, 'settings-page-header-left-meta'),
    ).not.toBeInTheDocument()

    rerender(<SettingsPageHeaderLeft heading="主体名称" description={0} />)

    expect(
      getSlot(container, 'settings-page-header-left-description'),
    ).toHaveTextContent('0')
  })

  it('allows callers to override default text truncation classes', () => {
    const { container } = render(
      <SettingsPageHeaderLeft
        heading="主体名称"
        description="主体描述"
        headingClassName="overflow-visible text-clip whitespace-normal"
        descriptionClassName="overflow-visible text-clip whitespace-normal"
      />,
    )

    expect(getSlot(container, 'settings-page-header-left-heading')).toHaveClass(
      'whitespace-normal',
    )
    expect(getSlot(container, 'settings-page-header-left-heading')).toHaveClass(
      'overflow-visible',
      'text-clip',
      'whitespace-normal',
    )
    expect(
      getSlot(container, 'settings-page-header-left-description'),
    ).toHaveClass('whitespace-normal')
    expect(
      getSlot(container, 'settings-page-header-left-description'),
    ).toHaveClass('overflow-visible', 'text-clip', 'whitespace-normal')
  })
})

describe('SettingsPageHeaderRight', () => {
  it('supports multiple items and mixed interactive ReactNode children', () => {
    const { container } = render(
      <SettingsPageHeaderRight
        id="right-content"
        className="custom-right"
        aria-label="辅助信息"
      >
        <SettingsPageHeaderRightItem title="第一项" />
        <a href="/help">帮助链接</a>
        <button type="button">自定义操作</button>
        <SettingsPageHeaderRightItem title="第四项" />
      </SettingsPageHeaderRight>,
    )

    const root = getSlot(container, 'settings-page-header-right')

    expect(root).toHaveAttribute('id', 'right-content')
    expect(root).toHaveAttribute('aria-label', '辅助信息')
    expect(root).toHaveClass('custom-right', 'flex-wrap', 'min-w-0')
    expect(
      container.querySelectorAll(
        '[data-slot="settings-page-header-right-item"]',
      ),
    ).toHaveLength(2)
    expect(screen.getByRole('link', { name: '帮助链接' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '自定义操作' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})

describe('SettingsPageHeaderRightItem', () => {
  it('renders icon, title, and description with the shared visual defaults', () => {
    const { container } = render(
      <SettingsPageHeaderRightItem
        icon={<svg aria-hidden="true" data-testid="item-icon" />}
        title="信息标题"
        description="信息描述"
        className="custom-item"
        titleClassName="custom-title"
        descriptionClassName="custom-description"
      />,
    )

    const root = getSlot(container, 'settings-page-header-right-item')
    const icon = getSlot(container, 'settings-page-header-right-item-icon')
    const title = getSlot(container, 'settings-page-header-right-item-title')
    const description = getSlot(
      container,
      'settings-page-header-right-item-description',
    )

    expect(root).toHaveClass('custom-item', 'flex', 'min-w-0')
    expect(icon).toHaveClass('shrink-0', 'text-muted-foreground')
    expect(icon).toHaveClass('[&>svg]:size-4')
    expect(icon).toHaveClass('@3xl/settings-page-header:[&>svg]:size-5')
    expect(screen.getByTestId('item-icon')).toBeInTheDocument()
    expect(title).toHaveClass(
      'truncate',
      'text-sm',
      'custom-title',
      '@3xl/settings-page-header:text-base',
    )
    expect(description).toHaveClass(
      'truncate',
      'text-xs',
      'custom-description',
      '@3xl/settings-page-header:text-sm',
    )
  })

  it('omits optional icon and description wrappers when absent', () => {
    const { container } = render(
      <SettingsPageHeaderRightItem title="只有标题" icon={null} />,
    )

    expect(
      getSlot(container, 'settings-page-header-right-item-icon'),
    ).not.toBeInTheDocument()
    expect(
      getSlot(container, 'settings-page-header-right-item-description'),
    ).not.toBeInTheDocument()
    expect(
      getSlot(container, 'settings-page-header-right-item-title'),
    ).toHaveTextContent('只有标题')
  })

  it('allows callers to override icon SVG dimensions and text truncation', () => {
    const { container } = render(
      <SettingsPageHeaderRightItem
        icon={<svg aria-hidden="true" />}
        title="很长的标题"
        description="很长的描述"
        iconClassName="[&>svg]:size-6 @3xl/settings-page-header:[&>svg]:size-6"
        titleClassName="overflow-visible text-clip whitespace-normal"
        descriptionClassName="overflow-visible text-clip whitespace-normal"
      />,
    )

    const icon = getSlot(container, 'settings-page-header-right-item-icon')
    const title = getSlot(container, 'settings-page-header-right-item-title')
    const description = getSlot(
      container,
      'settings-page-header-right-item-description',
    )

    expect(icon).toHaveClass('[&>svg]:size-6')
    expect(icon).not.toHaveClass('[&>svg]:size-4')
    expect(title).toHaveClass('whitespace-normal')
    expect(title).toHaveClass(
      'overflow-visible',
      'text-clip',
      'whitespace-normal',
    )
    expect(description).toHaveClass('whitespace-normal')
    expect(description).toHaveClass(
      'overflow-visible',
      'text-clip',
      'whitespace-normal',
    )
  })
})

describe('SettingsPageHeader content composition', () => {
  it('composes the new content components inside the existing header slots', () => {
    render(
      <SettingsPageHeader
        title="个人资料"
        left={
          <SettingsPageHeaderLeft
            media={<span>头像</span>}
            heading="Echo User"
            description="echo.user@example.com"
            meta="管理员账户"
          />
        }
        right={
          <SettingsPageHeaderRight>
            <SettingsPageHeaderRightItem
              icon={<svg aria-hidden="true" />}
              title="账号安全"
              description="保护状态良好"
            />
            <SettingsPageHeaderRightItem
              title="当前设备"
              description="在线 · Windows"
            />
          </SettingsPageHeaderRight>
        }
      />,
    )

    expect(
      screen.getByRole('heading', { level: 1, name: '个人资料' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Echo User')).toBeInTheDocument()
    expect(screen.getByText('echo.user@example.com')).toBeInTheDocument()
    expect(screen.getByText('管理员账户')).toBeInTheDocument()
    expect(screen.getByText('保护状态良好')).toBeInTheDocument()
    expect(screen.getByText('在线 · Windows')).toBeInTheDocument()
  })
})

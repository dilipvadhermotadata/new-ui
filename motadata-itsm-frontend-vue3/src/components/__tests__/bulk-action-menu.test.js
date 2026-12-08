import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import BulkActionMenu from '@components/bulk-action-menu.vue'

const MDropdownStub = {
  name: 'MDropdown',
  props: ['open'],
  emits: ['openChange'],
  template: '<div class="stub-MDropdown"><slot name="trigger" /><slot name="menu" /></div>',
}

const MMenuStub = {
  name: 'MMenu',
  props: ['selectedKeys'],
  template: '<div class="stub-MMenu"><slot /></div>',
}

const MMenuItemStub = {
  name: 'MMenuItem',
  template: '<div class="stub-MMenuItem"><slot /></div>',
}

describe('BulkActionMenu', () => {
  const actions = ['assign', 'close', 'delete']

  const wrap = (props = {}) =>
    mount(BulkActionMenu, {
      props: { actions, ...props },
      global: {
        stubs: {
          MDropdown: MDropdownStub,
          MMenu: MMenuStub,
          MMenuItem: MMenuItemStub,
          MIcon: true,
        },
      },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('displays take_action text', () => {
    expect(wrap().text()).toContain('take_action')
  })

  it('renders MMenuItem for each action', () => {
    expect(wrap().findAll('.stub-MMenuItem')).toHaveLength(3)
  })

  it('applies disabled classes when disabled', () => {
    const trigger = wrap({ disabled: true }).find('a')
    expect(trigger.classes()).toContain('cursor-not-allowed')
  })

  it('applies enabled classes when not disabled', () => {
    expect(wrap().find('a').classes()).toContain('cursor-pointer')
  })

  it('does not open dropdown when disabled', () => {
    const w = wrap({ disabled: true })
    w.vm.$.setupState.handleDropdownVisibleChange(true)
    expect(w.vm.$.setupState.dropdownOpen).toBe(false)
  })

  it('opens dropdown when not disabled', () => {
    const w = wrap()
    w.vm.$.setupState.handleDropdownVisibleChange(true)
    expect(w.vm.$.setupState.dropdownOpen).toBe(true)
  })

  it('closes via hide method', () => {
    const w = wrap()
    w.vm.$.setupState.handleDropdownVisibleChange(true)
    w.vm.$.setupState.hide()
    expect(w.vm.$.setupState.dropdownOpen).toBe(false)
  })

  it('passes selectedKey to MMenu', () => {
    const menu = wrap({ selectedKey: 'assign' }).findComponent({ name: 'MMenu' })
    expect(menu.props('selectedKeys')).toEqual(['assign'])
  })

  it('passes undefined selectedKeys when no selectedKey', () => {
    expect(wrap().findComponent({ name: 'MMenu' }).props('selectedKeys')).toBeUndefined()
  })
})

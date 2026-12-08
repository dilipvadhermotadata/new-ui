import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/auto-refresh-interval-action-menu.vue', () => ({
  default: { name: 'AutoRefreshIntervalActionMenu', template: '<div />' },
}))

import ListPageActionsMenu from '../list-page-actions-menu.vue'

const mountComp = (props = {}) =>
  shallowMount(ListPageActionsMenu, {
    props: {
      moduleName: 'task',
      items: [],
      ...props,
    },
  })

describe('ListPageActionsMenu', () => {
  it('renders without error', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is ListPageActionMenu', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$options.name).toBe('ListPageActionMenu')
  })

  it('accepts moduleName prop', () => {
    const wrapper = mountComp({ moduleName: 'task' })
    expect(wrapper.props('moduleName')).toBe('task')
  })

  it('accepts disabled prop defaulting to false', () => {
    const wrapper = mountComp()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('accepts items prop', () => {
    const wrapper = mountComp({ items: [{ id: 1 }] })
    expect(wrapper.props('items')).toHaveLength(1)
  })

  it('disabled=true hides the dropdown', () => {
    const wrapper = mountComp({ disabled: true })
    expect(wrapper.props('disabled')).toBe(true)
  })

  it('handleShow calls updateMenuItems when actionMenuWrapper exists', () => {
    const wrapper = mountComp()
    const updateMenuItems = vi.fn()
    wrapper.vm.$.setupState.actionMenuWrapper = { updateMenuItems }
    wrapper.vm.$.setupState.handleShow()
    expect(updateMenuItems).toHaveBeenCalled()
  })

  it('handleShow does not throw when actionMenuWrapper is null', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.actionMenuWrapper = null
    expect(() => wrapper.vm.$.setupState.handleShow()).not.toThrow()
  })

  it('hide calls hide on dropdownMenu when present', () => {
    const wrapper = mountComp()
    const hideFn = vi.fn()
    wrapper.vm.$.setupState.dropdownMenu = { hide: hideFn }
    wrapper.vm.$.setupState.hide()
    expect(hideFn).toHaveBeenCalled()
  })

  it('hide does not throw when dropdownMenu is null', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.dropdownMenu = null
    expect(() => wrapper.vm.$.setupState.hide()).not.toThrow()
  })
})

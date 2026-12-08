import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key, count) => key,
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    autoRefreshIntervalTime: { value: (moduleName) => 5 },
  }),
  usePreferenceMethods: () => ({
    updateModulePreference: vi.fn().mockResolvedValue(undefined),
  }),
}))

import AutoRefreshIntervalActionMenu from '@components/auto-refresh-interval-action-menu.vue'

const stubs = {
  MPopover: {
    name: 'MPopover',
    props: ['open'],
    template: '<div><slot name="trigger" /><slot name="content" /></div>',
  },
}

describe('AutoRefreshIntervalActionMenu', () => {
  const wrap = (props = {}) =>
    mount(AutoRefreshIntervalActionMenu, {
      props: { moduleName: 'request', ...props },
      global: { stubs },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('shows auto_refresh_interval text', () => {
    expect(wrap().text()).toContain('auto_refresh_interval')
  })

  it('has intervalOptions with expected values', () => {
    const w = wrap()
    const options = w.vm.$.setupState.intervalOptions
    expect(options.length).toBeGreaterThanOrEqual(6)
    expect(options[0].key).toBe(0) // none
    expect(options[1].key).toBe(5)
  })

  it('starts with isOpen as false', () => {
    expect(wrap().vm.$.setupState.isOpen).toBe(false)
  })

  it('handleHide closes the popover', () => {
    const w = wrap()
    w.vm.$.setupState.isOpen = true
    w.vm.$.setupState.handleHide()
    expect(w.vm.$.setupState.isOpen).toBe(false)
  })

  it('renders trigger slot with icon and text', () => {
    const w = wrap()
    expect(w.find('#action-menu-child').exists()).toBe(true)
  })
})

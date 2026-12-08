import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({
    isPortalLogin: false,
  }),
}))

vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

vi.mock('@components/hoverable-action.vue', () => ({
  default: {
    name: 'HoverableAction',
    template:
      '<div class="hoverable-action"><slot :stickAction="() => {}" :unstickAction="() => {}" /></div>',
  },
}))

import SingleItem from '../single-item.vue'

const defaultItem = {
  id: 1,
  title: 'New notification',
  read: false,
  createdTime: Date.now() - 5000,
  performerType: 'user',
  performerId: 10,
  refModel: 'request',
  links: [],
  metadata: { objectData: { statusId: 2 } },
}

const mountComp = (props = {}) =>
  mount(SingleItem, {
    props: { item: defaultItem, ...props },
  })

describe('SingleItem', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders notification title', () => {
    const wrapper = mountComp()
    expect(wrapper.text()).toContain('New notification')
  })

  it('getModuleName maps asset_hardware to asset', () => {
    const wrapper = mountComp({ item: { ...defaultItem, refModel: 'asset_hardware' } })
    const state = wrapper.vm.$.setupState
    expect(state.getModuleName).toBe('asset')
  })

  it('getModuleName maps asset_software to asset', () => {
    const wrapper = mountComp({ item: { ...defaultItem, refModel: 'asset_software' } })
    const state = wrapper.vm.$.setupState
    expect(state.getModuleName).toBe('asset')
  })

  it('getModuleName returns refModel for non-asset', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.getModuleName).toBe('request')
  })

  it('formatTimeAgo returns "just now" for recent dates', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.formatTimeAgo(Date.now() - 30 * 1000)
    expect(result).toBe('just now')
  })

  it('formatTimeAgo returns minutes ago', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.formatTimeAgo(Date.now() - 5 * 60 * 1000)
    expect(result).toContain('m ago')
  })

  it('formatTimeAgo returns hours ago', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.formatTimeAgo(Date.now() - 2 * 60 * 60 * 1000)
    expect(result).toContain('h ago')
  })

  it('formatTimeAgo returns days ago', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.formatTimeAgo(Date.now() - 2 * 24 * 60 * 60 * 1000)
    expect(result).toContain('d ago')
  })

  it('isPortalLogin is false by default', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isPortalLogin).toBe(false)
  })

  it('clicking the notification emits open', async () => {
    const wrapper = mountComp()
    await wrapper.find('.notification-drawer').trigger('click')
    expect(wrapper.emitted('open')).toEqual([[defaultItem]])
  })

  it('clicking the read dot emits markAsRead without open', async () => {
    const wrapper = mount(SingleItem, {
      props: { item: defaultItem },
      global: {
        stubs: {
          MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
        },
      },
    })
    await wrapper.findAllComponents({ name: 'MIcon' })[0].trigger('click')
    expect(wrapper.emitted('markAsRead')).toEqual([[defaultItem]])
    expect(wrapper.emitted('open')).toBeUndefined()
  })
})

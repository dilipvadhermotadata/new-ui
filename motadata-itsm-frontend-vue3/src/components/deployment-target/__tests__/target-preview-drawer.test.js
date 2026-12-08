import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/item-selection-list/computer-list.vue', () => ({
  default: { name: 'ComputerSelectionList', template: '<div />' },
}))

vi.mock('@data/remote-deployment', () => ({
  transformComputerScopeRestsForServer: vi.fn(() => []),
}))

vi.mock('@modules/computer/computer-api', () => ({
  computerTargetPreviewApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@constants', () => ({ default: { PATCH_COMPUTERS: 'patch_computers' } }))

import TargetPreviewDrawer from '../target-preview-drawer.vue'

describe('TargetPreviewDrawer', () => {
  it('renders without errors', () => {
    const wrapper = mount(TargetPreviewDrawer)
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mount(TargetPreviewDrawer)
    expect(wrapper.props('target')).toEqual({})
  })

  it('isDrawerOpen starts as false', () => {
    const wrapper = mount(TargetPreviewDrawer)
    const ss = wrapper.vm.$.setupState
    expect(ss.isDrawerOpen).toBe(false)
  })

  it('targetData computed adds preview flag', () => {
    const wrapper = mount(TargetPreviewDrawer, {
      props: { target: { id: 1, computerScopeRests: [] } },
    })
    const ss = wrapper.vm.$.setupState
    expect(ss.targetData.preview).toBe(true)
  })
})

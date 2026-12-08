import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../approval-asset-update-data.vue', () => ({
  default: { name: 'ApprovalAssetUpdateData', template: '<div />', props: ['stageId'] },
}))

import ApprovalAssetUpdateDrawer from '../approval-asset-update-drawer.vue'

describe('ApprovalAssetUpdateDrawer', () => {
  it('renders without errors', () => {
    const wrapper = mount(ApprovalAssetUpdateDrawer, {
      props: { stageId: 1 },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with drawer closed', () => {
    const wrapper = mount(ApprovalAssetUpdateDrawer, {
      props: { stageId: 1 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.showDrawer).toBe(false)
  })

  it('triggerAction emits trigger and opens drawer after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mount(ApprovalAssetUpdateDrawer, {
      props: { stageId: 1 },
    })
    const state = wrapper.vm.$.setupState
    state.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(500)
    expect(state.showDrawer).toBe(true)
    vi.useRealTimers()
  })
})

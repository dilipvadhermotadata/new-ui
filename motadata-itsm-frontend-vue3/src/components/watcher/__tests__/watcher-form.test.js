import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockInit = vi.fn().mockResolvedValue(undefined)

vi.mock('@/state/user-group', () => ({
  useUserGroupStore: () => ({
    init: mockInit,
  }),
}))

import WatcherForm from '../watcher-form.vue'

describe('WatcherForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mount(WatcherForm, {
      props: { modelValue: { technicians: [], technicianGroups: [] } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls userGroupStore.init on mount', async () => {
    mount(WatcherForm, {
      props: { modelValue: { technicians: [], technicianGroups: [] } },
    })
    await vi.waitFor(() => {
      expect(mockInit).toHaveBeenCalled()
    })
  })

  it('formData computed getter returns modelValue', () => {
    const value = { technicians: [1, 2], technicianGroups: [3] }
    const wrapper = mount(WatcherForm, {
      props: { modelValue: value },
    })
    const state = wrapper.vm.$.setupState
    expect(state.formData).toMatchObject(value)
  })

  it('formData computed setter emits change', async () => {
    const wrapper = mount(WatcherForm, {
      props: { modelValue: { technicians: [], technicianGroups: [] } },
    })
    const state = wrapper.vm.$.setupState
    const newValue = { technicians: [5], technicianGroups: [] }
    state.formData = newValue
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0][0]).toMatchObject(newValue)
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

import WatcherActionInput from '../watcher-action-input.vue'

describe('WatcherActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultProps = {
    modelValue: {},
    fieldActionTypeMap: {},
    fieldDetailsMap: {},
  }

  it('renders without errors', () => {
    const wrapper = mount(WatcherActionInput, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads technicians from modelValue', () => {
    const wrapper = mount(WatcherActionInput, {
      props: { ...defaultProps, modelValue: { technicians: [1, 2] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.technicians).toEqual([1, 2])
  })

  it('emits update:modelValue with technicians when set', async () => {
    const wrapper = mount(WatcherActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.technicians = [5]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ technicians: [5] })
  })

  it('reads technicianGroups from modelValue', () => {
    const wrapper = mount(WatcherActionInput, {
      props: { ...defaultProps, modelValue: { technicianGroups: [10] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.technicianGroups).toEqual([10])
  })

  it('emits update:modelValue with technicianGroups when set', async () => {
    const wrapper = mount(WatcherActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.technicianGroups = [20]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ technicianGroups: [20] })
  })

  it('reads technicianSetActionType from modelValue', () => {
    const wrapper = mount(WatcherActionInput, {
      props: { ...defaultProps, modelValue: { technicianSetActionType: 'from' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.technicianSetActionType).toBe('from')
  })

  it('reads groupSetActionType from modelValue', () => {
    const wrapper = mount(WatcherActionInput, {
      props: { ...defaultProps, modelValue: { groupSetActionType: 'to' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.groupSetActionType).toBe('to')
  })

  it('techniciansValidation requires when technicianGroups is empty', () => {
    const wrapper = mount(WatcherActionInput, {
      props: { ...defaultProps, modelValue: { technicianGroups: [] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.techniciansValidation.required).toBe(true)
  })

  it('techniciansValidation not required when technicianGroups has items', () => {
    const wrapper = mount(WatcherActionInput, {
      props: { ...defaultProps, modelValue: { technicianGroups: [1] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.techniciansValidation.required).toBe(false)
  })

  it('technicianGroupsValidation requires when technicians is empty', () => {
    const wrapper = mount(WatcherActionInput, {
      props: { ...defaultProps, modelValue: { technicians: [] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.technicianGroupsValidation.required).toBe(true)
  })

  it('technicianGroupsValidation not required when technicians has items', () => {
    const wrapper = mount(WatcherActionInput, {
      props: { ...defaultProps, modelValue: { technicians: [1] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.technicianGroupsValidation.required).toBe(false)
  })

  it('watch groupSetActionType clears technicianGroups when type changes', async () => {
    const wrapper = mount(WatcherActionInput, {
      props: { ...defaultProps, modelValue: { groupSetActionType: 'to', technicianGroups: [1] } },
    })
    await wrapper.setProps({ modelValue: { groupSetActionType: 'from', technicianGroups: [1] } })
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const lastEmit = emitted[emitted.length - 1][0]
    expect(lastEmit.technicianGroups).toBeUndefined()
  })

  it('watch technicianSetActionType clears technicians when type changes', async () => {
    const wrapper = mount(WatcherActionInput, {
      props: { ...defaultProps, modelValue: { technicianSetActionType: 'to', technicians: [1] } },
    })
    await wrapper.setProps({ modelValue: { technicianSetActionType: 'from', technicians: [1] } })
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const lastEmit = emitted[emitted.length - 1][0]
    expect(lastEmit.technicians).toBeUndefined()
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../computer-form.vue', () => ({
  default: {
    name: 'ComputerForm',
    props: ['formData', 'fetchFn'],
    template: '<div class="computer-form-stub" />',
  },
}))

import MissingComputerDrawer from '../missing-computer-drawer.vue'

const mountComp = (props = {}) =>
  mount(MissingComputerDrawer, {
    props: {
      submitFn: vi.fn().mockResolvedValue({}),
      fetchFn: vi.fn().mockResolvedValue({}),
      ...props,
    },
  })

describe('MissingComputerDrawer', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows add_missing_endpoint text', () => {
    const wrapper = mountComp()
    expect(wrapper.text()).toContain('add_missing_endpoint')
  })

  it('showSaveButton is false when formData is empty', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.showSaveButton).toBe(false)
  })

  it('showSaveButton is true when agentIds has items', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.formData = { endPointIds: [1, 2] }
    await wrapper.vm.$nextTick()
    expect(state.showSaveButton).toBe(true)
  })

  it('showSaveButton is true when computerScopeRests has items', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.formData = { computerScopeRests: [{ id: 1 }] }
    await wrapper.vm.$nextTick()
    expect(state.showSaveButton).toBe(true)
  })

  it('trigger emits trigger event and opens drawer after timeout', () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.trigger()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(state.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    expect(state.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('cancelAction closes the drawer', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.cancelAction()
    expect(state.isDrawerOpen).toBe(false)
  })

  it('handleSubmit calls submitFn and emits refresh on success', async () => {
    const submitFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComp({ submitFn })
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.formData = { endPointIds: [1] }
    await state.handleSubmit()
    expect(submitFn).toHaveBeenCalledWith({ endPointIds: [1] })
    expect(state.processing).toBe(false)
    expect(state.isDrawerOpen).toBe(false)
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  // BugHunt #367: the drawer stays mounted, so the previous selection was resubmitted
  it('clears the previous endpoint selection when the drawer is reopened', () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState

    state.trigger()
    vi.advanceTimersByTime(400)
    state.formData = { endPointIds: [1, 2], computerScopeRests: [{ id: 3 }] }
    state.processing = true
    state.isDrawerOpen = false

    state.trigger()
    vi.advanceTimersByTime(400)
    vi.useRealTimers()

    expect(state.formData).toEqual({})
    expect(state.processing).toBe(false)
    expect(state.isDrawerOpen).toBe(true)
    expect(state.showSaveButton).toBe(false)
  })

  it('handleSubmit sets processing to false on error', async () => {
    const submitFn = vi.fn().mockRejectedValue(new Error('fail'))
    const wrapper = mountComp({ submitFn })
    const state = wrapper.vm.$.setupState
    await state.handleSubmit()
    expect(state.processing).toBe(false)
  })
})

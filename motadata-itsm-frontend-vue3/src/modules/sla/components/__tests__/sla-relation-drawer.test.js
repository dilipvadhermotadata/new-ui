import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../sla-relation-selection.vue', () => ({
  default: { template: '<div />', name: 'SlaRelationSelection' },
}))

import { shallowMount } from '@vue/test-utils'
import SlaRelationDrawer from '../sla-relation-drawer.vue'

function mount(props = {}) {
  return shallowMount(SlaRelationDrawer, {
    props: {
      resourceId: 1,
      ...props,
    },
  })
}

describe('SlaRelationDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('showDrawer starts as false', () => {
    const wrapper = mount()
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('triggerAction emits trigger event', () => {
    const wrapper = mount()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('triggerAction sets showDrawer to true after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mount()
    wrapper.vm.triggerAction()
    expect(wrapper.vm.showDrawer).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showDrawer).toBe(true)
    vi.useRealTimers()
  })

  it('accepts resourceId prop', () => {
    const wrapper = mount({ resourceId: 42 })
    expect(wrapper.vm.$props.resourceId).toBe(42)
  })

  it('showDrawer can be set to false to close', async () => {
    vi.useFakeTimers()
    const wrapper = mount()
    wrapper.vm.triggerAction()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showDrawer).toBe(true)
    wrapper.vm.showDrawer = false
    expect(wrapper.vm.showDrawer).toBe(false)
    vi.useRealTimers()
  })
})

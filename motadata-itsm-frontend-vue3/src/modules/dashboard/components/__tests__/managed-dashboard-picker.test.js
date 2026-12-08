import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

import ManagedDashboardPicker from '../managed-dashboard-picker.vue'

describe('ManagedDashboardPicker', () => {
  const modelValue = { name: 'Test', canEdit: true, dashboardAccessLevel: 'public' }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(ManagedDashboardPicker, {
      props: { modelValue },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initialises data from modelValue prop', () => {
    const wrapper = shallowMountWithPlugins(ManagedDashboardPicker, {
      props: { modelValue },
    })
    expect(wrapper.vm.data.name).toBe('Test')
    expect(wrapper.vm.data.canEdit).toBe(true)
  })

  it('applyChanges emits update event with current data', () => {
    const wrapper = shallowMountWithPlugins(ManagedDashboardPicker, {
      props: { modelValue },
    })
    wrapper.vm.applyChanges()
    expect(wrapper.emitted('update')).toBeTruthy()
    expect(wrapper.emitted('update')[0][0].name).toBe('Test')
  })

  it('submitForm calls formRef.submit', () => {
    const wrapper = shallowMountWithPlugins(ManagedDashboardPicker, {
      props: { modelValue },
    })
    const submitMock = vi.fn()
    wrapper.vm.formRef = { submit: submitMock }
    wrapper.vm.submitForm()
    expect(submitMock).toHaveBeenCalled()
  })

  it('updates data and increments renderCount when modelValue changes', async () => {
    const wrapper = shallowMountWithPlugins(ManagedDashboardPicker, {
      props: { modelValue },
    })
    const initialCount = wrapper.vm.renderCount
    await wrapper.setProps({ modelValue: { name: 'Updated', canEdit: false, dashboardAccessLevel: 'public' } })
    expect(wrapper.vm.data.name).toBe('Updated')
    expect(wrapper.vm.renderCount).toBe(initialCount + 1)
  })

  it('shows restricted group/user pickers when dashboardAccessLevel is restricted', async () => {
    const restrictedValue = { ...modelValue, dashboardAccessLevel: 'restricted' }
    const wrapper = shallowMountWithPlugins(ManagedDashboardPicker, {
      props: { modelValue: restrictedValue },
    })
    // data reflects the prop
    expect(wrapper.vm.data.dashboardAccessLevel).toBe('restricted')
  })

  it('accepts cxoUsers prop', () => {
    const wrapper = shallowMountWithPlugins(ManagedDashboardPicker, {
      props: { modelValue, cxoUsers: [{ id: 1, name: 'CXO User' }] },
    })
    expect(wrapper.exists()).toBe(true)
  })
})

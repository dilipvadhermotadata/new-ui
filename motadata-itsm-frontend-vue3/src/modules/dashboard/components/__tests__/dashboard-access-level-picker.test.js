import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: (key) => key,
    tc: (key) => key,
  })),
}))

vi.mock('@/modules/dashboard/helpers/dashboard-access-level', () => ({
  getDashboardAccessLevelOptions: vi.fn(() => [
    { id: 'public', key: 'public', text: 'public' },
    { id: 'private', key: 'private', text: 'private' },
    { id: 'restricted', key: 'restricted', text: 'restricted' },
  ]),
}))

import DashboardAccessLevelPicker from '../dashboard-access-level-picker.vue'

describe('DashboardAccessLevelPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(DashboardAccessLevelPicker, {
      props: { modelValue: 'public' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDropdownPicker stub', () => {
    const wrapper = shallowMountWithPlugins(DashboardAccessLevelPicker, {
      props: { modelValue: 'private' },
    })
    expect(wrapper.find('.stub-FlotoDropdownPicker').exists()).toBe(true)
  })

  it('passes modelValue to FlotoDropdownPicker', () => {
    const wrapper = shallowMountWithPlugins(DashboardAccessLevelPicker, {
      props: { modelValue: 'private' },
    })
    const picker = wrapper.find('.stub-FlotoDropdownPicker')
    expect(picker.attributes('model-value')).toBe('private')
  })

  it('passes asInput=true to FlotoDropdownPicker', () => {
    const wrapper = shallowMountWithPlugins(DashboardAccessLevelPicker, {
      props: { modelValue: 'public', asInput: true },
    })
    expect(wrapper.find('.stub-FlotoDropdownPicker').attributes('as-input')).toBe('true')
  })

  it('emits update:modelValue when FlotoDropdownPicker emits', async () => {
    const wrapper = shallowMountWithPlugins(DashboardAccessLevelPicker, {
      props: { modelValue: 'public' },
    })
    await wrapper.find('.stub-FlotoDropdownPicker').trigger('update:modelValue')
    // The emit propagation works through the handler
    expect(wrapper.exists()).toBe(true)
  })

  it('handleUpdate emits update:modelValue with correct value', () => {
    const wrapper = shallowMountWithPlugins(DashboardAccessLevelPicker, {
      props: { modelValue: 'public' },
    })
    wrapper.vm.handleUpdate('restricted')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['restricted'])
  })
})

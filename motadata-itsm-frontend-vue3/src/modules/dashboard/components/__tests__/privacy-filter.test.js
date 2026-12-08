import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
  })),
}))

import PrivacyFilter from '../privacy-filter.vue'

describe('PrivacyFilter', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(PrivacyFilter, {
      props: { modelValue: 'all' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDropdownPicker stub', () => {
    const wrapper = shallowMountWithPlugins(PrivacyFilter, {
      props: { modelValue: 'predefined' },
    })
    expect(wrapper.find('.stub-FlotoDropdownPicker').exists()).toBe(true)
  })

  it('passes modelValue to FlotoDropdownPicker', () => {
    const wrapper = shallowMountWithPlugins(PrivacyFilter, {
      props: { modelValue: 'predefined' },
    })
    expect(wrapper.find('.stub-FlotoDropdownPicker').attributes('model-value')).toBe('predefined')
  })

  it('defaults modelValue to all', () => {
    const wrapper = shallowMountWithPlugins(PrivacyFilter, {
      props: {},
    })
    expect(wrapper.find('.stub-FlotoDropdownPicker').attributes('model-value')).toBe('all')
  })

  it('selectedFilter resolves to matching option', () => {
    const wrapper = shallowMountWithPlugins(PrivacyFilter, {
      props: { modelValue: 'created_by_me' },
    })
    expect(wrapper.vm.selectedFilter.key).toBe('created_by_me')
  })

  it('selectedFilter falls back to first option for unknown key', () => {
    const wrapper = shallowMountWithPlugins(PrivacyFilter, {
      props: { modelValue: 'nonexistent' },
    })
    expect(wrapper.vm.selectedFilter.key).toBe('all')
  })

  it('provides 4 filter options', () => {
    const wrapper = shallowMountWithPlugins(PrivacyFilter, {
      props: { modelValue: 'all' },
    })
    expect(wrapper.vm.options.length).toBe(4)
  })
})

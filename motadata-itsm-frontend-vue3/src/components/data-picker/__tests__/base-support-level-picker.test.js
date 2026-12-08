import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: vi.fn((k) => k) }),
}))

import FlotoSupportLevelPicker from '../_base-support-level-picker.vue'

const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
  props: ['options', 'disabled'],
}

const mountComponent = (opts = {}) =>
  shallowMount(FlotoSupportLevelPicker, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        FlotoDropdownPicker: FlotoDropdownPickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoSupportLevelPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('passes options to FlotoDropdownPicker', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(true)
    expect(picker.props('options')).toHaveLength(5)
  })

  it('has 5 tier options (tier0 through tier4)', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')

    const expectedKeys = ['tier0', 'tier1', 'tier2', 'tier3', 'tier4']
    expect(options.map((o) => o.key)).toEqual(expectedKeys)
  })

  it('each option has matching id and key', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')

    options.forEach((opt) => {
      expect(opt.id).toBe(opt.key)
    })
  })

  it('each option has a text containing the translated tier label', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')

    options.forEach((opt, index) => {
      expect(opt.text).toBe(`tier ${index}`)
    })
  })
})

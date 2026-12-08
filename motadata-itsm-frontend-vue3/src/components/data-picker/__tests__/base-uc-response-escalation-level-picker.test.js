import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (k) => k),
  getRootTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
}))

import FlotoUCResponseEscalationLevelPicker from '../_base-uc-response-escalation-level-picker.vue'

const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
  props: ['options', 'disabled'],
}

const mountComponent = (opts = {}) =>
  shallowMount(FlotoUCResponseEscalationLevelPicker, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        FlotoDropdownPicker: FlotoDropdownPickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoUCResponseEscalationLevelPicker', () => {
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

  it('has 5 level options (level_1_violated through level_5_violated)', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')

    const expectedKeys = [
      'level_1_violated',
      'level_2_violated',
      'level_3_violated',
      'level_4_violated',
      'level_5_violated',
    ]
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

  it('each option text contains level number', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')

    options.forEach((opt, index) => {
      expect(opt.text).toBe(`level ${index + 1}`)
    })
  })
})

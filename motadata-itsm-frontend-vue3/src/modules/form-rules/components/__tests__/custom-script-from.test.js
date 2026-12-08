import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@components/code-editor.vue', () => ({
  default: { name: 'CodeEditor', template: '<div />', props: ['modelValue', 'options'] },
}))

import CustomScriptForm from '../custom-script-from.vue'

const makeFormData = (overrides = {}) => ({
  name: '',
  description: '',
  content: '',
  ...overrides,
})

describe('CustomScriptForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(CustomScriptForm, {
      props: { formData: makeFormData(), resetForm: vi.fn() },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with disabled=true without errors', () => {
    const wrapper = shallowMountWithPlugins(CustomScriptForm, {
      props: { formData: makeFormData(), resetForm: vi.fn(), disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders name field', () => {
    const wrapper = shallowMountWithPlugins(CustomScriptForm, {
      props: { formData: makeFormData({ name: 'My Script' }), resetForm: vi.fn() },
    })
    expect(wrapper.html()).toContain('name-input')
  })

  it('renders content field', () => {
    const wrapper = shallowMountWithPlugins(CustomScriptForm, {
      props: { formData: makeFormData(), resetForm: vi.fn() },
    })
    expect(wrapper.html()).toContain('content-input')
  })

  it('renders code editor component', () => {
    const wrapper = shallowMountWithPlugins(CustomScriptForm, {
      props: { formData: makeFormData(), resetForm: vi.fn() },
    })
    expect(wrapper.findComponent({ name: 'CodeEditor' }).exists()).toBe(true)
  })
})

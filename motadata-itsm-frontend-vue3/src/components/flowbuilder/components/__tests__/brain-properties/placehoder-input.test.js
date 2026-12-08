import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    template: '<div />',
    props: ['moduleName', 'availableKeywords', 'placement'],
    emits: ['selected'],
  },
}))
vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'test-guid'),
}))
vi.mock('@/constants', () => ({
  default: { REQUEST: 'request' },
}))

import PlaceholderInput from '../../brain-properties/placehoder-input.vue'

const mountComponent = (props = {}) =>
  shallowMount(PlaceholderInput, {
    props: {
      modelValue: 'hello',
      label: 'Response',
      ...props,
    },
  })

describe('PlaceholderInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('handleChange emits update:modelValue', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleChange('new value')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe('new value')
  })

  it('does not show KeywordSelector when allowedKeyword is false', () => {
    const wrapper = mountComponent({ allowedKeyword: false })
    expect(wrapper.findComponent({ name: 'KeywordSelector' }).exists()).toBe(false)
  })

  it('shows KeywordSelector when allowedKeyword is true', () => {
    const wrapper = mountComponent({ allowedKeyword: true })
    expect(wrapper.findComponent({ name: 'KeywordSelector' }).exists()).toBe(true)
  })
})

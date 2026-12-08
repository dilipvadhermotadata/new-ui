import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { inject, defineComponent } from 'vue'

const mockGetSuggestedFieldValueApi = vi.fn().mockResolvedValue([])
const mockSmartSuggestionsApi = vi.fn().mockResolvedValue({ fields: [] })

vi.mock('@/modules/smart-suggestion/smart-suggestions-api', () => ({
  getSuggestedFieldValueApi: (...args) => mockGetSuggestedFieldValueApi(...args),
  smartSuggestionsApi: (...args) => mockSmartSuggestionsApi(...args),
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request' },
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    defaultListingColumns: { value: () => [] },
    myAllowedModules: { value: [] },
  }),
}))

vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({
    aiEnabled: { value: false },
  }),
}))

import SuggestedFieldValueProvider from '../suggested-field-value-provider.vue'

const defaultProps = {
  resourceList: [],
  moduleName: 'request',
}

describe('SuggestedFieldValueProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(SuggestedFieldValueProvider, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mount(SuggestedFieldValueProvider, {
      props: defaultProps,
      slots: { default: '<div class="child">child</div>' },
    })
    expect(wrapper.find('.child').exists()).toBe(true)
  })

  it('provides suggestedFieldValuesContext to children', () => {
    let injected
    const Child = defineComponent({
      setup() {
        injected = inject('suggestedFieldValuesContext')
      },
      template: '<div />',
    })
    mount(SuggestedFieldValueProvider, {
      props: defaultProps,
      slots: { default: Child },
    })
    expect(injected).toBeDefined()
  })

  it('suggestedFieldValuesContext has name and fetch function', () => {
    let injected
    const Child = defineComponent({
      setup() {
        injected = inject('suggestedFieldValuesContext')
      },
      template: '<div />',
    })
    mount(SuggestedFieldValueProvider, {
      props: defaultProps,
      slots: { default: Child },
    })
    expect(injected.name).toBe('suggestedFieldValue')
    expect(typeof injected.getsuggestedFieldValues).toBe('function')
  })

  it('suggestedFieldValuesContext has suggestedFieldValues property', () => {
    let injected
    const Child = defineComponent({
      setup() {
        injected = inject('suggestedFieldValuesContext')
      },
      template: '<div />',
    })
    mount(SuggestedFieldValueProvider, {
      props: defaultProps,
      slots: { default: Child },
    })
    expect(injected).toHaveProperty('suggestedFieldValues')
  })

  it('does not call API for non-allowed modules', async () => {
    mount(SuggestedFieldValueProvider, {
      props: { resourceList: [{ id: 1 }], moduleName: 'asset' },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(mockGetSuggestedFieldValueApi).not.toHaveBeenCalled()
  })

  it('does not call API when aiEnabled is false', async () => {
    mount(SuggestedFieldValueProvider, {
      props: { resourceList: [{ id: 1 }], moduleName: 'request' },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(mockGetSuggestedFieldValueApi).not.toHaveBeenCalled()
  })

  it('checkListingColumnsCondition defaults to false', () => {
    const wrapper = mount(SuggestedFieldValueProvider, { props: defaultProps })
    expect(wrapper.props('checkListingColumnsCondition')).toBe(false)
  })

  it('getsuggestedFieldValues does not throw', async () => {
    const wrapper = mount(SuggestedFieldValueProvider, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    await expect(state.getsuggestedFieldValues()).resolves.not.toThrow()
  })

  it('getSuggestions does not throw', async () => {
    const wrapper = mount(SuggestedFieldValueProvider, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    await expect(state.getSuggestions()).resolves.not.toThrow()
  })
})

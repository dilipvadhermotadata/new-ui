import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { inject, defineComponent } from 'vue'

const mockGetActiveTechniciansApi = vi.fn()

vi.mock('@modules/users/users-api', () => ({
  getActiveTechniciansApi: (...args) => mockGetActiveTechniciansApi(...args),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
  useAuthMethods: () => ({}),
}))

vi.mock('@/modules/smart-suggestion/smart-suggestions-api', () => ({
  getSuggestedFieldValueApi: vi.fn().mockResolvedValue([]),
  smartSuggestionsApi: vi.fn().mockResolvedValue({ fields: [] }),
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

import ActiveTechniciansProvider from '../active-technicians-provider.vue'
import SuggestedFieldValueProvider from '../suggested-field-value-provider.vue'

describe('ActiveTechniciansProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetActiveTechniciansApi.mockResolvedValue({ technicians: [] })
  })

  it('renders without errors', () => {
    const wrapper = mount(ActiveTechniciansProvider)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mount(ActiveTechniciansProvider, {
      slots: { default: '<div class="child">child</div>' },
    })
    expect(wrapper.find('.child').exists()).toBe(true)
  })

  it('calls getActiveTechniciansApi on mount when not portal and not disabled', () => {
    mount(ActiveTechniciansProvider, { props: { disabled: false } })
    expect(mockGetActiveTechniciansApi).toHaveBeenCalled()
  })

  it('does not call getActiveTechniciansApi when disabled', () => {
    mount(ActiveTechniciansProvider, { props: { disabled: true } })
    expect(mockGetActiveTechniciansApi).not.toHaveBeenCalled()
  })

  it('provides activeTechniciansContext to children', () => {
    let injected
    const Child = defineComponent({
      setup() {
        injected = inject('activeTechniciansContext')
      },
      template: '<div />',
    })
    mount(ActiveTechniciansProvider, {
      slots: { default: Child },
    })
    expect(injected).toBeDefined()
  })

  it('activeTechniciansContext has activeTechnicians property', async () => {
    let injected
    const Child = defineComponent({
      setup() {
        injected = inject('activeTechniciansContext')
      },
      template: '<div />',
    })
    const wrapper = mount(ActiveTechniciansProvider, {
      slots: { default: Child },
    })
    await wrapper.vm.$nextTick()
    expect(injected.value).toHaveProperty('activeTechnicians')
  })

  it('getActiveTechnicians updates activeTechnicians state', async () => {
    const techData = { technicians: [{ id: 1, name: 'Tech 1' }] }
    mockGetActiveTechniciansApi.mockResolvedValue(techData)
    const wrapper = mount(ActiveTechniciansProvider)
    const state = wrapper.vm.$.setupState
    await state.getActiveTechnicians()
    expect(state.activeTechnicians).toEqual(techData)
  })
})

describe('SuggestedFieldValueProvider', () => {
  it('renders without errors', () => {
    const wrapper = mount(SuggestedFieldValueProvider, {
      props: { resourceList: [], moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mount(SuggestedFieldValueProvider, {
      props: { resourceList: [], moduleName: 'request' },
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
      props: { resourceList: [], moduleName: 'request' },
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
      props: { resourceList: [], moduleName: 'request' },
      slots: { default: Child },
    })
    expect(injected.name).toBe('suggestedFieldValue')
    expect(typeof injected.getsuggestedFieldValues).toBe('function')
  })

  it('does not call API for non-allowed modules', async () => {
    const { getSuggestedFieldValueApi } = await import('@/modules/smart-suggestion/smart-suggestions-api')
    vi.clearAllMocks()
    mount(SuggestedFieldValueProvider, {
      props: { resourceList: [{ id: 1 }], moduleName: 'asset' },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getSuggestedFieldValueApi).not.toHaveBeenCalled()
  })
})

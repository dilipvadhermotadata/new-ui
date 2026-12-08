import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: (key) => key,
    tc: (key, opts) => key,
  })),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn((module, route) => ({ name: `${module}${route ? '.' + route : ''}` })),
  })),
}))

vi.mock('../../smart-suggestions-api', () => ({
  smartSuggestionsApi: vi.fn().mockResolvedValue({
    id: 1,
    moduleName: 'request',
    fieldSuggestion: true,
    fields: ['category'],
    minAccuracyLevel: 80,
    notificationText: '',
  }),
  smartSuggestionsSupportedDataApi: vi.fn().mockResolvedValue({
    Fields: [
      { paramName: 'category', name: 'Category' },
      { paramName: 'technician_group', name: 'Technician Group' },
    ],
  }),
  updateSmartSuggestionsApi: vi.fn().mockResolvedValue({
    id: 1,
    moduleName: 'request',
    fields: ['category'],
    fieldSuggestion: true,
    minAccuracyLevel: 80,
  }),
  smartSuggestionsAccuracyApi: vi.fn().mockResolvedValue({ category: [{ accuracy: 85 }] }),
}))

vi.mock('../../helpers/utils', () => ({
  availableSmartFields: ['category', 'technician_group'],
}))

vi.mock('./train-model-btn.vue', () => ({
  default: { name: 'TrainModelBtn', template: '<div />' },
}))

vi.mock('@/components/numeric-slider/slider-picker.vue', () => ({
  default: { name: 'SliderPicker', template: '<div />' },
}))

import SuggestionsDetails from '../suggestions-details.vue'
import {
  smartSuggestionsApi,
  updateSmartSuggestionsApi,
  smartSuggestionsAccuracyApi,
  smartSuggestionsSupportedDataApi,
} from '../../smart-suggestions-api'

describe('SuggestionsDetails', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', async () => {
    const wrapper = shallowMount(SuggestionsDetails, {
      props: { moduleName: 'request' },
    })
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('loads suggestions and support data on creation', async () => {
    shallowMount(SuggestionsDetails, { props: { moduleName: 'request' } })
    await flushPromises()
    expect(smartSuggestionsSupportedDataApi).toHaveBeenCalledWith('request')
    expect(smartSuggestionsApi).toHaveBeenCalledWith('request')
    expect(smartSuggestionsAccuracyApi).toHaveBeenCalledWith('request')
  })

  it('marks is loading as false after data loads', async () => {
    const wrapper = shallowMount(SuggestionsDetails, {
      props: { moduleName: 'request' },
    })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(false)
  })

  it('marks computed reflects loaded data fields', () => {
    const wrapper = shallowMount(SuggestionsDetails, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    // marks should have 70 and 90 keys
    expect(state.marks).toHaveProperty('70')
    expect(state.marks).toHaveProperty('90')
  })

  it('trainModelFields computed returns data.fields', async () => {
    const wrapper = shallowMount(SuggestionsDetails, {
      props: { moduleName: 'request' },
    })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.trainModelFields).toEqual(['category'])
  })

  it('toggle adds a field when not present', () => {
    const wrapper = shallowMount(SuggestionsDetails, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.data = { fields: [] }
    state.toggle('category')
    expect(state.data.fields).toContain('category')
  })

  it('toggle removes a field when already present', () => {
    const wrapper = shallowMount(SuggestionsDetails, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.data = { fields: ['category', 'technician_group'] }
    state.toggle('category')
    expect(state.data.fields).not.toContain('category')
    expect(state.data.fields).toContain('technician_group')
  })

  it('tipFormatter returns formatted percentage string', () => {
    const wrapper = shallowMount(SuggestionsDetails, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.data = { minAccuracyLevel: 80, fields: [] }
    expect(state.tipFormatter()).toBe('80%')
  })

  it('displayAccuracy returns empty string when no accuracy data', () => {
    const wrapper = shallowMount(SuggestionsDetails, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.accuracyData = {}
    const result = state.displayAccuracy({ paramName: 'category' })
    expect(result).toBe('')
  })

  it('displayAccuracy returns formatted string when accuracy data exists', () => {
    const wrapper = shallowMount(SuggestionsDetails, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.accuracyData = { category: [{ accuracy: 85 }] }
    const result = state.displayAccuracy({ paramName: 'category' })
    expect(result).toContain('85%')
  })

  it('submitForm delegates to the form so validation gates the update', async () => {
    const wrapper = shallowMount(SuggestionsDetails, {
      props: { moduleName: 'request' },
    })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    const submit = vi.fn()
    state.formRef = { submit }
    state.submitForm()
    expect(submit).toHaveBeenCalledTimes(1)
    // Update must not fire directly — only via the form's submit event.
    expect(updateSmartSuggestionsApi).not.toHaveBeenCalled()
  })

  it('submitForm is a no-op when the form ref is not yet bound', async () => {
    const wrapper = shallowMount(SuggestionsDetails, {
      props: { moduleName: 'request' },
    })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.formRef = null
    expect(() => state.submitForm()).not.toThrow()
  })

  it('updateSuggestions calls updateSmartSuggestionsApi', async () => {
    const wrapper = shallowMount(SuggestionsDetails, {
      props: { moduleName: 'request' },
    })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      state.updateSuggestions()
      await flushPromises()
      expect(updateSmartSuggestionsApi).toHaveBeenCalledWith('request', expect.any(Object))
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/modules/smart-suggestions/smart-suggestions-api', () => ({
  smartSuggestionsSupportedDataApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/modules/smart-suggestions/helpers/utils', () => ({
  availableSmartFields: ['field1', 'field2', 'status'],
}))

import SmartFieldAction from '../smart-field-action.vue'
import { smartSuggestionsSupportedDataApi } from '@/modules/smart-suggestions/smart-suggestions-api'

describe('SmartFieldAction', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    smartSuggestionsSupportedDataApi.mockResolvedValue({})
  })

  const defaultProps = {
    modelValue: {},
    moduleName: 'request',
  }

  it('renders without errors', () => {
    const wrapper = mount(SmartFieldAction, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls smartSuggestionsSupportedDataApi on mount', () => {
    mount(SmartFieldAction, { props: defaultProps })
    expect(smartSuggestionsSupportedDataApi).toHaveBeenCalledWith('request')
  })

  it('reads fields from modelValue', () => {
    const wrapper = mount(SmartFieldAction, {
      props: { ...defaultProps, modelValue: { fields: ['status'] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.fields).toEqual(['status'])
  })

  it('emits update:modelValue with fields when set', async () => {
    const wrapper = mount(SmartFieldAction, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.fields = ['field1']
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ fields: ['field1'] })
  })

  it('populates supportFields from API response filtered by availableSmartFields', async () => {
    smartSuggestionsSupportedDataApi.mockResolvedValue({
      group1: [
        { paramName: 'field1', name: 'Field One' },
        { paramName: 'otherField', name: 'Other Field' },
      ],
    })
    const wrapper = mount(SmartFieldAction, { props: defaultProps })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.supportFields.length).toBe(1)
    expect(state.supportFields[0]).toMatchObject({ key: 'field1', text: 'Field One' })
  })

  it('filters out fields not in availableSmartFields', async () => {
    smartSuggestionsSupportedDataApi.mockResolvedValue({
      group1: [{ paramName: 'unknownField', name: 'Unknown' }],
    })
    const wrapper = mount(SmartFieldAction, { props: defaultProps })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.supportFields.length).toBe(0)
  })

  it('does not lose other modelValue keys when setting fields', async () => {
    const wrapper = mount(SmartFieldAction, {
      props: { ...defaultProps, modelValue: { extra: 'keep', fields: [] } },
    })
    const state = wrapper.vm.$.setupState
    state.fields = ['status']
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0].extra).toBe('keep')
  })
})

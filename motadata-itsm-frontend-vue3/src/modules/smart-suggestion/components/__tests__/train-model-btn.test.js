import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: (key) => key,
    tc: (key) => key,
  })),
}))

vi.mock('../../smart-suggestions-api', () => ({
  smartSuggestionsTrainModelApi: vi.fn().mockResolvedValue({}),
}))

import TrainModelBtn from '../train-model-btn.vue'
import { smartSuggestionsTrainModelApi } from '../../smart-suggestions-api'

describe('TrainModelBtn', () => {
  const defaultProps = {
    moduleName: 'request',
    fields: ['category', 'technician_group'],
    supportData: {
      Fields: [
        { paramName: 'category', name: 'Category' },
        { paramName: 'technician_group', name: 'Technician Group' },
      ],
    },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(TrainModelBtn, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('suggestedFields computed returns the fields prop', () => {
    const wrapper = shallowMount(TrainModelBtn, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.suggestedFields).toEqual(['category', 'technician_group'])
  })

  it('showSelectAllCheckbox is true when more than 1 field', () => {
    const wrapper = shallowMount(TrainModelBtn, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.showSelectAllCheckbox).toBe(true)
  })

  it('showSelectAllCheckbox is false when only 1 field', () => {
    const wrapper = shallowMount(TrainModelBtn, {
      props: { ...defaultProps, fields: ['category'] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.showSelectAllCheckbox).toBe(false)
  })

  it('allFieldsMap computed maps paramName to name', () => {
    const wrapper = shallowMount(TrainModelBtn, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.allFieldsMap.category).toBe('Category')
    expect(state.allFieldsMap.technician_group).toBe('Technician Group')
  })

  it('selectedFields initializes to fields prop via watch', () => {
    const wrapper = shallowMount(TrainModelBtn, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.selectedFields).toEqual(['category', 'technician_group'])
  })

  it('handleChange adds field when checked', () => {
    const wrapper = shallowMount(TrainModelBtn, {
      props: { ...defaultProps, fields: [] },
    })
    const state = wrapper.vm.$.setupState
    state.selectedFields = []
    state.handleChange(true, 'category')
    expect(state.selectedFields).toContain('category')
  })

  it('handleChange removes field when unchecked', () => {
    const wrapper = shallowMount(TrainModelBtn, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleChange(false, 'category')
    expect(state.selectedFields).not.toContain('category')
  })

  it('handleSelectAll selects all fields when true', () => {
    const wrapper = shallowMount(TrainModelBtn, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.selectedFields = []
    state.handleSelectAll(true)
    expect(state.selectedFields).toEqual(['category', 'technician_group'])
  })

  it('handleSelectAll clears fields when false', () => {
    const wrapper = shallowMount(TrainModelBtn, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleSelectAll(false)
    expect(state.selectedFields).toEqual([])
  })

  it('handleCancel resets selectedFields and closes popover', () => {
    const wrapper = shallowMount(TrainModelBtn, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.selectedFields = []
    state.isOpen = true
    state.handleCancel()
    expect(state.selectedFields).toEqual(['category', 'technician_group'])
    expect(state.isOpen).toBe(false)
  })

  it('handleUpdate calls smartSuggestionsTrainModelApi with selected fields', async () => {
    const wrapper = shallowMount(TrainModelBtn, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    await state.handleUpdate()
    expect(smartSuggestionsTrainModelApi).toHaveBeenCalledWith('request', {
      fields: ['category', 'technician_group'],
    })
  })

  it('handleUpdate sets processing to true during call and false after', async () => {
    const wrapper = shallowMount(TrainModelBtn, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    smartSuggestionsTrainModelApi.mockResolvedValueOnce({})
    const promise = state.handleUpdate()
    expect(state.processing).toBe(true)
    await promise
    expect(state.processing).toBe(false)
  })

  it('isOpen starts as false', () => {
    const wrapper = shallowMount(TrainModelBtn, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.isOpen).toBe(false)
  })
})

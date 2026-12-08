import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const mockRiskTypeOptions = ref([])
const mockIsRiskTypeLoadedOption = ref(false)
const mockFetchRiskTypes = vi.fn()

vi.mock('@/state/risk-type', () => ({
  useRiskTypeComputed: vi.fn(() => ({
    riskTypeOptions: mockRiskTypeOptions,
    isRiskTypeLoadedOption: mockIsRiskTypeLoadedOption,
  })),
  useRiskTypeMethods: vi.fn(() => ({
    fetchRiskTypes: mockFetchRiskTypes,
  })),
}))

vi.mock('@/modules/change-management/change-management-api', () => ({
  getRiskTypesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

import FlotoRiskTypePicker from '../_base-risk-type-picker.vue'

const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
  props: ['options', 'modelValue', 'multiple', 'mandatory', 'searchable', 'validateArchivedValue', 'unassignedValue'],
  emits: ['update:model-value'],
}

const mountComponent = (opts = {}) =>
  shallowMount(FlotoRiskTypePicker, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        FlotoDropdownPicker: FlotoDropdownPickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoRiskTypePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockRiskTypeOptions.value = [
      { id: 1, key: 1, text: 'Low', archived: false },
      { id: 2, key: 2, text: 'Medium', archived: false },
      { id: 3, key: 3, text: 'High', archived: false },
    ]
    mockIsRiskTypeLoadedOption.value = true
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDropdownPicker', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(true)
  })

  it('passes searchable prop with default true', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('searchable')).toBe(true)
  })

  it('passes multiple prop', () => {
    const wrapper = mountComponent({ props: { multiple: true } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('multiple')).toBe(true)
  })

  it('passes mandatory prop', () => {
    const wrapper = mountComponent({ props: { mandatory: true } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('mandatory')).toBe(true)
  })

  it('emits update:modelValue when picker emits update:model-value', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:model-value', 2)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([2])
  })

  it('filters out archived options from store', () => {
    mockRiskTypeOptions.value = [
      { id: 1, key: 1, text: 'Low', archived: false },
      { id: 2, key: 2, text: 'Archived Risk', archived: true },
      { id: 3, key: 3, text: 'High', archived: false },
    ]
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const opts = picker.props('options')
    expect(opts).toHaveLength(2)
    expect(opts.every((o) => !o.archived)).toBe(true)
  })

  it('passes modelValue to picker', () => {
    const wrapper = mountComponent({ props: { modelValue: 1 } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('modelValue')).toBe(1)
  })

  it('calls fetchRiskTypes on mount when not loaded', () => {
    mockIsRiskTypeLoadedOption.value = false
    mountComponent()
    expect(mockFetchRiskTypes).toHaveBeenCalled()
  })

  it('does not call fetchRiskTypes on mount when already loaded', () => {
    mockIsRiskTypeLoadedOption.value = true
    mountComponent()
    expect(mockFetchRiskTypes).not.toHaveBeenCalled()
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const mockReasonTypeOptions = ref([])
const mockIsReasonTypeLoadedOption = ref(false)
const mockFetchReasonTypes = vi.fn()

vi.mock('@/state/reason-type', () => ({
  useReasonTypeComputed: vi.fn(() => ({
    reasonTypeOptions: mockReasonTypeOptions,
    isReasonTypeLoadedOption: mockIsReasonTypeLoadedOption,
  })),
  useReasonTypeMethods: vi.fn(() => ({
    fetchReasonTypes: mockFetchReasonTypes,
  })),
}))

vi.mock('@/modules/change-management/change-management-api', () => ({
  getReasonTypesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

import FlotoReasonTypePicker from '../_base-reason-type-picker.vue'

const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
  props: ['options', 'modelValue', 'multiple', 'searchable', 'validateArchivedValue', 'unassignedValue'],
  emits: ['update:model-value'],
}

const mountComponent = (opts = {}) =>
  shallowMount(FlotoReasonTypePicker, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        FlotoDropdownPicker: FlotoDropdownPickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoReasonTypePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockReasonTypeOptions.value = [
      { id: 1, key: 1, text: 'Hardware Failure', archived: false },
      { id: 2, key: 2, text: 'Software Bug', archived: false },
      { id: 3, key: 3, text: 'Security', archived: false },
    ]
    mockIsReasonTypeLoadedOption.value = true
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

  it('emits update:modelValue when picker emits update:model-value', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:model-value', 2)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([2])
  })

  it('filters out archived options from store', () => {
    mockReasonTypeOptions.value = [
      { id: 1, key: 1, text: 'Hardware Failure', archived: false },
      { id: 2, key: 2, text: 'Archived Reason', archived: true },
      { id: 3, key: 3, text: 'Security', archived: false },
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

  it('calls fetchReasonTypes on mount when not loaded', () => {
    mockIsReasonTypeLoadedOption.value = false
    mountComponent()
    expect(mockFetchReasonTypes).toHaveBeenCalled()
  })

  it('does not call fetchReasonTypes on mount when already loaded', () => {
    mockIsReasonTypeLoadedOption.value = true
    mountComponent()
    expect(mockFetchReasonTypes).not.toHaveBeenCalled()
  })
})

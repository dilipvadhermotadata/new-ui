import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const mockChangeTypeOptions = ref([])
const mockIsChangeTypeLoaded = ref(false)
const mockFetchChangeTypes = vi.fn()

vi.mock('@/state/change-type', () => ({
  useChangeTypeComputed: vi.fn(() => ({
    changeTypeOptions: mockChangeTypeOptions,
    isChangeTypeLoaded: mockIsChangeTypeLoaded,
  })),
  useChangeTypeMethods: vi.fn(() => ({
    fetchChangeTypes: mockFetchChangeTypes,
  })),
}))

vi.mock('@/modules/change-management/change-management-api', () => ({
  getChangeTypesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

import FlotoChangeTypePicker from '../_base-change-type-picker.vue'

const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
  props: ['options', 'modelValue', 'multiple', 'mandatory', 'searchable', 'validateArchivedValue', 'unassignedValue'],
  emits: ['update:modelValue'],
}

const mountComponent = (opts = {}) =>
  shallowMount(FlotoChangeTypePicker, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        FlotoDropdownPicker: FlotoDropdownPickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoChangeTypePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockChangeTypeOptions.value = [
      { id: 1, key: 1, text: 'Normal', archived: false },
      { id: 2, key: 2, text: 'Standard', archived: false },
      { id: 3, key: 3, text: 'Emergency', archived: false },
    ]
    mockIsChangeTypeLoaded.value = true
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

  it('emits update:modelValue when picker emits', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:modelValue', 2)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([2])
  })

  it('filters out archived options from store', () => {
    mockChangeTypeOptions.value = [
      { id: 1, key: 1, text: 'Normal', archived: false },
      { id: 2, key: 2, text: 'Archived Type', archived: true },
      { id: 3, key: 3, text: 'Emergency', archived: false },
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

  it('calls fetchChangeTypes on mount when not loaded', () => {
    mockIsChangeTypeLoaded.value = false
    mountComponent()
    expect(mockFetchChangeTypes).toHaveBeenCalled()
  })

  it('does not call fetchChangeTypes on mount when already loaded', () => {
    mockIsChangeTypeLoaded.value = true
    mountComponent()
    expect(mockFetchChangeTypes).not.toHaveBeenCalled()
  })
})

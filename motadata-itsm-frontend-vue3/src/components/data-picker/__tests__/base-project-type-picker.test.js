import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const mockProjectTypeOptions = ref([])
const mockIsProjectTypeLoadedOption = ref(false)
const mockFetchProjectTypes = vi.fn()

vi.mock('@/state/project-type', () => ({
  useProjectTypeComputed: vi.fn(() => ({
    projectTypeOptions: mockProjectTypeOptions,
    isProjectTypeLoadedOption: mockIsProjectTypeLoadedOption,
  })),
  useProjectTypeMethods: vi.fn(() => ({
    fetchProjectTypes: mockFetchProjectTypes,
  })),
}))

vi.mock('@/modules/project-management/project-management-api', () => ({
  getProjectTypesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

vi.mock('@/utils/value', () => ({
  getDropdownItemValue: vi.fn((u) => u.id || u.key),
}))

import FlotoProjectTypePicker from '../_base-project-type-picker.vue'

const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
  props: ['options', 'modelValue', 'multiple', 'mandatory', 'searchable', 'validateArchivedValue', 'unassignedValue'],
  emits: ['update:modelValue', 'change'],
}

const mountComponent = (opts = {}) =>
  shallowMount(FlotoProjectTypePicker, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        FlotoDropdownPicker: FlotoDropdownPickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoProjectTypePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockProjectTypeOptions.value = [
      { id: 1, key: 1, text: 'Waterfall', archived: false },
      { id: 2, key: 2, text: 'Agile', archived: false },
      { id: 3, key: 3, text: 'Hybrid', archived: false },
    ]
    mockIsProjectTypeLoadedOption.value = true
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
    mockProjectTypeOptions.value = [
      { id: 1, key: 1, text: 'Waterfall', archived: false },
      { id: 2, key: 2, text: 'Archived Type', archived: true },
      { id: 3, key: 3, text: 'Hybrid', archived: false },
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

  it('calls fetchProjectTypes on mount when not loaded', () => {
    mockIsProjectTypeLoadedOption.value = false
    mountComponent()
    expect(mockFetchProjectTypes).toHaveBeenCalled()
  })

  it('does not call fetchProjectTypes on mount when already loaded', () => {
    mockIsProjectTypeLoadedOption.value = true
    mountComponent()
    expect(mockFetchProjectTypes).not.toHaveBeenCalled()
  })
})

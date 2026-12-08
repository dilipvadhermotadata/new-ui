import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const mockCategories = [
  { id: 1, name: 'Hardware', order: 2 },
  { id: 2, name: 'Software', order: 1 },
  { id: 3, name: 'Network', order: 3 },
]

const mockGetCategoriesByModule = ref(vi.fn(() => mockCategories))
const mockFetchCategories = vi.fn().mockResolvedValue()

vi.mock('@/state/category', () => ({
  useCategoryComputed: vi.fn(() => ({
    getCategoriesByModule: mockGetCategoriesByModule,
  })),
  useCategoryMethods: vi.fn(() => ({
    fetchCategories: mockFetchCategories,
  })),
}))

vi.mock('../../modules/category/category-api', () => ({
  searchCategoriesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('../../data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

import FlotoServiceCategoryPicker from '../_base-service-category-picker.vue'

const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
  props: ['options', 'modelValue', 'searchable'],
  emits: ['update:modelValue'],
}

const mountComponent = (opts = {}) =>
  shallowMount(FlotoServiceCategoryPicker, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        FlotoDropdownPicker: FlotoDropdownPickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoServiceCategoryPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockGetCategoriesByModule.value = vi.fn(() => mockCategories)
    mockFetchCategories.mockResolvedValue()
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

  it('emits update:modelValue when picker emits', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:modelValue', 2)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([2])
  })

  it('calls fetchCategories on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(mockFetchCategories).toHaveBeenCalledWith('service_catalog')
  })

  it('maps categories to options format sorted by order', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    // Should be sorted by order: Software(1), Hardware(2), Network(3)
    expect(options.length).toBe(3)
    expect(options[0].text).toBe('Software')
    expect(options[0].key).toBe(2)
    expect(options[1].text).toBe('Hardware')
    expect(options[1].key).toBe(1)
    expect(options[2].text).toBe('Network')
    expect(options[2].key).toBe(3)
  })

  it('passes modelValue to picker', async () => {
    const wrapper = mountComponent({ props: { modelValue: 1 } })
    await flushPromises()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('modelValue')).toBe(1)
  })

  it('handles null modelValue', () => {
    const wrapper = mountComponent({ props: { modelValue: null } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('modelValue')).toBeNull()
  })
})

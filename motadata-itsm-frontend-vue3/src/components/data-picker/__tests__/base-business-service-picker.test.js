import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const mockBusinessServiceOptions = ref([
  { key: 1, id: 1, name: 'Service A', archived: false },
  { key: 2, id: 2, name: 'Service B', archived: false },
  { key: 3, id: 3, name: 'Service C', archived: true },
])
const mockIsBusinessServiceLoaded = ref(false)
const mockFetchBusinessServices = vi.fn()

vi.mock('@/state/business-service', () => ({
  useBusinessServiceComputed: vi.fn(() => ({
    businessServiceOptions: mockBusinessServiceOptions,
    isBusinessServiceLoaded: mockIsBusinessServiceLoaded,
  })),
  useBusinessServiceMethods: vi.fn(() => ({
    fetchBusinessServices: mockFetchBusinessServices,
  })),
}))

vi.mock('@/modules/business-service/business-service-api', () => ({
  getBusinessServiceApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

import BusinessServicePicker from '../_base-business-service-picker.vue'
import { getBusinessServiceApi } from '@/modules/business-service/business-service-api'

const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
  props: [
    'options',
    'modelValue',
    'multiple',
    'searchable',
    'validateArchivedValue',
    'unassignedValue',
  ],
  emits: ['update:modelValue'],
}

const mountComponent = (opts = {}) =>
  shallowMount(BusinessServicePicker, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        FlotoDropdownPicker: FlotoDropdownPickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoBusinessServicePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockBusinessServiceOptions.value = [
      { key: 1, id: 1, name: 'Service A', archived: false },
      { key: 2, id: 2, name: 'Service B', archived: false },
      { key: 3, id: 3, name: 'Service C', archived: true },
    ]
    mockIsBusinessServiceLoaded.value = false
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

  it('passes validateArchivedValue prop', () => {
    const wrapper = mountComponent({ props: { validateArchivedValue: true } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('validateArchivedValue')).toBe(true)
  })

  it('emits update:modelValue when picker emits', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:modelValue', 2)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([2])
  })

  it('filters out archived options', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    // archived option (id:3) should be filtered out
    const ids = options.map((o) => o.id)
    expect(ids).toContain(1)
    expect(ids).toContain(2)
    expect(ids).not.toContain(3)
  })

  it('passes modelValue to picker', () => {
    const wrapper = mountComponent({ props: { modelValue: 1 } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('modelValue')).toBe(1)
  })

  it('calls fetchBusinessServices on mount when not loaded', () => {
    mockIsBusinessServiceLoaded.value = false
    mountComponent()
    expect(mockFetchBusinessServices).toHaveBeenCalled()
  })

  it('does not call fetchBusinessServices on mount when already loaded', () => {
    mockIsBusinessServiceLoaded.value = true
    mountComponent()
    expect(mockFetchBusinessServices).not.toHaveBeenCalled()
  })

  it('includes selected archived option as disabled when modelValue references archived item', () => {
    const wrapper = mountComponent({ props: { modelValue: 3 } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    const archivedOption = options.find((o) => o.id === 3)
    expect(archivedOption).toBeTruthy()
    expect(archivedOption.disabled).toBe(true)
  })
})

// TFS-50965: an extra option (the condition builder's None) picked after mount re-fires the value
// watcher, where getCurrentInstance() was null, so it read as missing and was fetched.
describe('FlotoBusinessServicePicker — an extra option picked after mount', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    getBusinessServiceApi.mockClear()
  })

  it('is not fetched as a missing item', async () => {
    const w = mountComponent({
      props: { modelValue: [1], multiple: true },
      attrs: { 'additional-options': [{ id: 0, key: 0, name: 'None' }] },
    })
    await flushPromises()

    await w.setProps({ modelValue: [1, 0] })
    await flushPromises()

    expect(getBusinessServiceApi).not.toHaveBeenCalled()
  })
})

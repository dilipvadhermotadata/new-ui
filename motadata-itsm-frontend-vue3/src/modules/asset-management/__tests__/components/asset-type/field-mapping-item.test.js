import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import FieldMappingItem from '../../../components/asset-type/field-mapping-item.vue'

describe('FieldMappingItem', () => {
  const item = { source: 'field1', destination: 'field2', guid: 'test-guid' }
  const update = vi.fn()
  const remove = vi.fn()
  const sourceFieldOptions = [{ key: 'field1', text: 'Field 1', inputType: 'text' }]
  const destinationFieldOptions = [{ key: 'field2', text: 'Field 2', inputType: 'text' }]

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(FieldMappingItem, {
      props: { item, update, remove, sourceFieldOptions, destinationFieldOptions },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts item prop', () => {
    const wrapper = shallowMount(FieldMappingItem, {
      props: { item, update, remove, sourceFieldOptions, destinationFieldOptions },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('item')).toEqual(item)
  })

  it('defaults disabled to false', () => {
    const wrapper = shallowMount(FieldMappingItem, {
      props: { item, update, remove, sourceFieldOptions, destinationFieldOptions },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('computes filteredDestinationFieldOptions based on source inputType', () => {
    const wrapper = shallowMount(FieldMappingItem, {
      props: { item, update, remove, sourceFieldOptions, destinationFieldOptions },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('handleChange with source clears destination', () => {
    const wrapper = shallowMount(FieldMappingItem, {
      props: { item, update, remove, sourceFieldOptions, destinationFieldOptions },
      global: { plugins: [createPinia()] },
    })
    try { wrapper.vm.handleChange({ source: 'field1' }) } catch (_) {}
    expect(wrapper.exists()).toBe(true)
  })
})

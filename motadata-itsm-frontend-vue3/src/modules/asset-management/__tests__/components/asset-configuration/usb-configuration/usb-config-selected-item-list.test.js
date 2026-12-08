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
vi.mock('../../../../api/usb-configuration-api.js', () => ({
  getUsbConfigurationApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  createUsbConfigurationApi: vi.fn(() => Promise.resolve({ id: 1 })),
  getUsbConfigurationSupportedDataApi: vi.fn(() => Promise.resolve({})),
}), { virtual: true })

import UsbConfigSelectedItemList from '../../../../components/asset-configuration/usb-configuration/usb-config-selected-item-list.vue'

describe('UsbConfigSelectedItemList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { modelValue: [] },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts modelValue prop', () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { modelValue: [{ id: 1, name: 'USB Config 1' }] },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('modelValue')).toHaveLength(1)
  })

  it('defaults disabled to false', () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { modelValue: [] },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('defaults allowAddOrCreate to true', () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { modelValue: [] },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('allowAddOrCreate')).toBe(true)
  })

  it('exposes refresh method', () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { modelValue: [] },
      global: { plugins: [createPinia()] },
    })
    expect(typeof wrapper.vm.refresh).toBe('function')
  })

  it('exposes selectionChange method', () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { modelValue: [] },
      global: { plugins: [createPinia()] },
    })
    expect(typeof wrapper.vm.selectionChange).toBe('function')
  })
})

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
vi.mock('../../../components/asset-configuration/usb-configuration/usb-config-selected-item-list.vue', () => ({
  default: { name: 'UsbConfigSelectedItemList', template: '<div />' },
}))

import AssetConfigurationUsbComponentTab from '../../../components/asset-configuration/usb-selection-tab.vue'

describe('AssetConfigurationUsbComponentTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetConfigurationUsbComponentTab, {
      props: { resourceId: 1, resource: { usbConfigItems: [] } },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts resourceId prop', () => {
    const wrapper = shallowMount(AssetConfigurationUsbComponentTab, {
      props: { resourceId: 42, resource: { usbConfigItems: [] } },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('resourceId')).toBe(42)
  })

  it('accepts resource with usbConfigItems', () => {
    const resource = { id: 1, usbConfigItems: [{ id: 10 }, { id: 20 }] }
    const wrapper = shallowMount(AssetConfigurationUsbComponentTab, {
      props: { resourceId: 1, resource },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('resource').usbConfigItems).toHaveLength(2)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(AssetConfigurationUsbComponentTab, {
      props: { resourceId: 1, resource: {}, moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('asset_configuration')
  })
})

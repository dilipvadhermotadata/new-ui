import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('../../components/barcode-configuration-drawer.vue', () => ({ default: { template: '<div />', name: 'BarcodeConfigurationDrawer' } }))
vi.mock('./reprint-barcode.vue', () => ({ default: { template: '<div />', name: 'ReprintBarcode' } }))

const { getBarcodesApi } = vi.hoisted(() => ({
  getBarcodesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))
vi.mock('../../api/barcode-api', () => ({
  getBarcodesApi,
}))

import BarcodeList from '../../views/barcode-list.vue'

describe('BarcodeList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(BarcodeList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(BarcodeList, {
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('autoGenerationStrategy')
    expect(keys).toContain('prefix')
    expect(keys).toContain('actions')
  })

  it('getBarcodes calls getBarcodesApi', () => {
    const wrapper = shallowMount(BarcodeList, {
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.getBarcodes(10, 0, 'createdTime')
    expect(getBarcodesApi).toHaveBeenCalled()
  })
})

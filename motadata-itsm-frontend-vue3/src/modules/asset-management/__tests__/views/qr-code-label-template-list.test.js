import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
  },
}))
vi.mock('@/components/custom-icon/asset-type-icon.vue', () => ({ default: { template: '<div />', name: 'AssetTypeIcon' } }))
vi.mock('../../components/qr-code-label-template-form.vue', () => ({ default: { template: '<div />', name: 'QRCodeLabelTemplateForm' } }))
vi.mock('../../api/qr-code-label-template.api', () => ({
  getQRCodeLabelTemplatesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteQRCodeLabelTemplateApi: vi.fn(() => Promise.resolve()),
  updateQRCodeLabelTemplateApi: vi.fn(() => Promise.resolve({})),
  createQRCodeLabelTemplateApi: vi.fn(() => Promise.resolve({})),
}))

import QRCodeLabelTemplateList from '../../views/qr-code-label-template-list.vue'

describe('QRCodeLabelTemplateList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(QRCodeLabelTemplateList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('searchTerm starts as empty string', () => {
    const wrapper = shallowMount(QRCodeLabelTemplateList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('currentModule initializes to ASSET_HARDWARE', () => {
    const wrapper = shallowMount(QRCodeLabelTemplateList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.currentModule).toBe('asset_hardware')
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(QRCodeLabelTemplateList, {
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('assetTypeId')
    expect(keys).toContain('actions')
  })

  it('availableModuleTabs has 3 entries', () => {
    const wrapper = shallowMount(QRCodeLabelTemplateList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.availableModuleTabs).toHaveLength(3)
  })
})

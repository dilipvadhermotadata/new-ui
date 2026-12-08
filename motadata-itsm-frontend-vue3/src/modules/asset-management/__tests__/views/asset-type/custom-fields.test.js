import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@src/workers', () => ({ hierarchyWorker: { someMethod: vi.fn() } }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({
    params: {},
    query: { moduleName: 'asset', type: 'assettype' },
    meta: {},
    name: 'test-route',
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: vi.fn(() => 'asset'),
}))
vi.mock('../../components/asset-type/asset-custom-form.vue', () => ({ default: { template: '<div />', name: 'AssetCustomForm' } }))

import AssetCustomFields from '../../../views/asset-type/custom-fields.vue'

describe('AssetCustomFields view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AssetCustomFields, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('moduleName is from route query', () => {
    const wrapper = shallowMount(AssetCustomFields, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.moduleName).toBe('asset')
  })

  it('fieldAttributes computed returns object with model', () => {
    const wrapper = shallowMount(AssetCustomFields, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.fieldAttributes.model).toBe('asset')
  })
})

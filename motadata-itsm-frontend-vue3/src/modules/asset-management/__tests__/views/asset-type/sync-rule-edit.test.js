import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(() => Promise.resolve()), back: vi.fn() }),
  useRoute: () => ({
    params: { id: '1' },
    query: { moduleName: 'asset', type: 'assettype', parentId: '5' },
    meta: {},
    name: 'test-route',
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'edit-asset-type' })) })),
}))
vi.mock('@/constants', () => ({ default: { ASSET: 'asset', ASSET_HARDWARE: 'asset_hardware' } }))
vi.mock('../../components/asset-type/sync-rule-form.vue', () => ({ default: { template: '<div />', name: 'SyncRuleForm' } }))
vi.mock('../../api/sync-rule-api.js', () => ({
  getSyncRuleApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Test' })),
  updateSyncRuleApi: vi.fn(() => Promise.resolve({})),
  getSupportDataApi: vi.fn(() => Promise.resolve({})),
}))

import EditSyncRule from '../../../views/asset-type/sync-rule-edit.vue'

describe('EditSyncRule view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(EditSyncRule, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('loading starts as true', () => {
    const wrapper = shallowMount(EditSyncRule, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.loading).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(EditSyncRule, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('backRoute returns a route', () => {
    const wrapper = shallowMount(EditSyncRule, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.backRoute).toBeDefined()
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({
    params: {},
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
  createSyncRuleApi: vi.fn(() => Promise.resolve({ id: 1 })),
  getSyncRuleApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Test' })),
  getSupportDataApi: vi.fn(() => Promise.resolve({})),
}))

import CreateSyncRule from '../../../views/asset-type/sync-rule-create.vue'

describe('CreateSyncRule view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(CreateSyncRule, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('loading starts as true', () => {
    const wrapper = shallowMount(CreateSyncRule, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.loading).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(CreateSyncRule, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('defaultValue has qualifications structure', () => {
    const wrapper = shallowMount(CreateSyncRule, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.defaultValue.qualifications.groups).toEqual([])
  })

  it('backRoute computed returns route', () => {
    const wrapper = shallowMount(CreateSyncRule, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.backRoute).toBeDefined()
  })
})

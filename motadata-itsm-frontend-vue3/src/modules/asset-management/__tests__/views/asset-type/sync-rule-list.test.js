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
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/constants', () => ({ default: { ASSET: 'asset', CMDB: 'cmdb' } }))
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: { value: ['asset'] } })),
}))
vi.mock('../../api/sync-rule-api.js', () => ({
  getSyncRulesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteSyncRuleApi: vi.fn(() => Promise.resolve()),
  toggleEnableApi: vi.fn(() => Promise.resolve({})),
  bulkUpdateSyncRuleApi: vi.fn(() => Promise.resolve([])),
}))

import SyncRuleList from '../../../views/asset-type/sync-rule-list.vue'

describe('SyncRuleList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(SyncRuleList, {
      props: { moduleName: 'asset', resourceId: 5, type: 'assettype' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('searchTerm starts as empty string', () => {
    const wrapper = shallowMount(SyncRuleList, {
      props: { moduleName: 'asset', resourceId: 5, type: 'assettype' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('canCreate returns true', () => {
    const wrapper = shallowMount(SyncRuleList, {
      props: { moduleName: 'asset', resourceId: 5, type: 'assettype' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.canCreate).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(SyncRuleList, {
      props: { moduleName: 'asset', resourceId: 5, type: 'assettype' },
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('enabled')
    expect(keys).toContain('actions')
  })
})

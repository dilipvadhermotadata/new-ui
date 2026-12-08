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
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('../../components/asset-configuration/bulk-actions.vue', () => ({ default: { template: '<div />', name: 'AssetConfiguartionBulkActions' } }))
vi.mock('@/modules/remote-deployment/components/bulk-update-error-drawer.vue', () => ({ default: { template: '<div />', name: 'AssetConfigurationBulkUpdateErrorDrawer' } }))
vi.mock('@/components/resource/resource-list-title.vue', () => ({ default: { template: '<div />', name: 'ResourceListTitle' } }))
vi.mock('../../components/asset-configuration/asset-configuration-form.vue', () => ({ default: { template: '<div />', name: 'AssetConfigurationForm' } }))
vi.mock('@/components/data-picker/deployment-policy-picker.vue', () => ({ default: { template: '<div />', name: 'DeploymentPolicyPicker' } }))
vi.mock('../../components/asset-configuration/asset-configuration-archived-drawer.vue', () => ({ default: { template: '<div />', name: 'AssetConfigurationArchivedDrawer' } }))
vi.mock('@/modules/remote-deployment/remote-deployment-api', () => ({
  updateApi: vi.fn(() => Promise.resolve({})),
  deleteApi: vi.fn(() => Promise.resolve()),
}))
vi.mock('../../api/asset-configuration-api', () => ({
  searchAssetConfigurationApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn(() => '2024-01-01') }))

import AssetConfigurationList from '../../../views/asset-configuration/list.vue'

describe('AssetConfigurationList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AssetConfigurationList, {
      props: { moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('searchTerm starts as empty string', () => {
    const wrapper = shallowMount(AssetConfigurationList, {
      props: { moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('bulkUpdateErrors starts as null', () => {
    const wrapper = shallowMount(AssetConfigurationList, {
      props: { moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.bulkUpdateErrors).toBeNull()
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(AssetConfigurationList, {
      props: { moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('remoteDeployStage')
  })

  it('handleBulkUpdateErrors sets bulkUpdateErrors', () => {
    const wrapper = shallowMount(AssetConfigurationList, {
      props: { moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.handleBulkUpdateErrors([{ error: 'test' }])
    expect(wrapper.vm.bulkUpdateErrors).toHaveLength(1)
  })
})

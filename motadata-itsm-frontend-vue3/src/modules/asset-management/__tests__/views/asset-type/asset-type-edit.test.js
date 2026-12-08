import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

const { fetchCiTypes, fetchAssetTypes, routeState, routerSpies, licenseState, ciTypeState } =
  vi.hoisted(() => ({
    fetchCiTypes: vi.fn(() => Promise.resolve()),
    fetchAssetTypes: vi.fn(() => Promise.resolve()),
    routeState: {
      query: { moduleName: 'asset', type: 'assettype', tabName: '' },
      params: { id: '10' },
    },
    routerSpies: {
      push: vi.fn(),
      replace: vi.fn(() => Promise.resolve()),
      getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
    },
    licenseState: { value: ['asset'] },
    ciTypeState: { value: [] },
  }))

vi.mock('@src/workers', () => ({ hierarchyWorker: { someMethod: vi.fn() } }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerSpies.push, replace: routerSpies.replace, back: vi.fn() }),
  useRoute: () => ({
    params: routeState.params,
    query: routeState.query,
    meta: {},
    name: 'test-route',
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: routerSpies.getModuleRoute })),
}))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', ASSET_HARDWARE: 'asset_hardware' },
}))
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: licenseState })),
}))
vi.mock('@state/ci-type/helpers', () => ({
  useCiTypeComputed: vi.fn(() => ({ ciTypes: ciTypeState })),
  useCiTypeMethods: vi.fn(() => ({ fetchCiTypes })),
}))
vi.mock('@state/asset-type/helpers', () => ({
  useAssetTypeMethods: vi.fn(() => ({ fetchAssetTypes })),
}))
vi.mock('@/data/recursive', () => ({ findValuePath: vi.fn(() => []) }))
import { findValuePath } from '@/data/recursive'
vi.mock('@/modules/asset-management/api/asset-type-api', () => ({
  getAssetTypeConfigInfoApi: vi.fn(() => Promise.resolve({})),
  getAssetTypeApi: vi.fn(() => Promise.resolve({ id: 10, canEdit: true })),
  updateAssetTypeApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@/modules/asset-management/api/asset-relationship-type-api', () => ({
  getRelationshipTypesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))
vi.mock('../../api/asset-type-api.js', () => ({
  getAssetTypeConfigInfoApi: vi.fn(() => Promise.resolve({})),
  getAssetTypeApi: vi.fn(() => Promise.resolve({ id: 10, canEdit: true })),
  updateAssetTypeApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@/modules/asset-management/components/asset-type/asset-type-form.vue', () => ({
  default: {
    name: 'AssetTypeForm',
    emits: ['submit'],
    render() {
      return h('div', this.$slots.default?.())
    },
  },
}))
vi.mock('@/modules/asset-management/components/asset-type/asset-form-tab.vue', () => ({
  default: { template: '<div />', name: 'AssetFormTab' },
}))
vi.mock('@/modules/asset-management/views/asset-type/sync-rule-list.vue', () => ({
  default: { template: '<div />', name: 'SyncRuleList' },
}))
vi.mock('@/modules/asset-management/components/asset-type/suggested-relationship.vue', () => ({
  default: { template: '<div />', name: 'SuggestedRelationship' },
}))
vi.mock(
  '@/modules/asset-management/components/asset-type/asset-ci-unique-identifier-tab.vue',
  () => ({
    default: { template: '<div />', name: 'AssetCiUniqueIdentifire' },
  })
)

import * as assetTypeApi from '@/modules/asset-management/api/asset-type-api'
import { getAssetTypeConfigInfoApi as cfgApi } from '@/modules/asset-management/api/asset-type-api'
import { getRelationshipTypesApi } from '@/modules/asset-management/api/asset-relationship-type-api'
import EditAssetType from '../../../views/asset-type/asset-type-edit.vue'

describe('EditAssetType view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    // Mock window.location.href
    Object.defineProperty(window, 'location', {
      value: { href: 'http://localhost/test' },
      writable: true,
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(EditAssetType, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('loading starts as true', () => {
    const wrapper = shallowMount(EditAssetType, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.loading).toBe(true)
  })

  it('currentTab starts at asset_form', () => {
    const wrapper = shallowMount(EditAssetType, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.currentTab).toBe('asset_form')
  })

  it('moduleName is from route query', () => {
    const wrapper = shallowMount(EditAssetType, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.moduleName).toBe('asset')
  })

  it('handleUpdateAssetType force-refreshes the asset-type cache (asset module)', async () => {
    // Asset/CI types have no socket invalidation; an edit must force-refresh the
    // cached pickers. For the asset module that is the asset-type store. The
    // refresh only runs inside updateAssetTypeApi's .then, so being called
    // implies the update resolved.
    const wrapper = shallowMount(EditAssetType, { global: { plugins: [createPinia()] } })
    wrapper.vm.handleUpdateAssetType({ id: 10, name: 'X' }, false)
    await flushPromises()
    expect(fetchAssetTypes).toHaveBeenCalledWith({ force: true })
    expect(fetchCiTypes).not.toHaveBeenCalled()
  })
})

describe('EditAssetType flows', () => {
  const stubs = {
    FlotoContentLoader: {
      render() {
        return h('div', this.$slots.default?.())
      },
    },
    MAffix: {
      render() {
        return h('div', this.$slots.default?.())
      },
    },
    MTab: {
      name: 'MTab',
      props: ['value'],
      emits: ['change'],
      render() {
        return h('div', this.$slots.default?.())
      },
    },
    MTabPane: {
      name: 'MTabPane',
      props: ['tab'],
      render() {
        return h('i', { class: 'pane' }, this.tab)
      },
    },
  }
  const mountIt = () => mount(EditAssetType, { global: { plugins: [createPinia()], stubs } })
  const resetRoute = (query = {}, params = { id: '10' }) => {
    routeState.query = { moduleName: 'asset', type: 'assettype', tabName: '', ...query }
    routeState.params = params
  }

  beforeEach(() => {
    vi.clearAllMocks()
    resetRoute()
    licenseState.value = ['asset']
    ciTypeState.value = []
    findValuePath.mockReturnValue([])
    assetTypeApi.getAssetTypeApi.mockResolvedValue({ id: 10 })
    assetTypeApi.updateAssetTypeApi.mockResolvedValue({ id: 10, name: 'new' })
    assetTypeApi.getAssetTypeConfigInfoApi.mockResolvedValue({ model: 'asset_hardware' })
    cfgApi.mockResolvedValue({ model: 'asset_hardware' })
  })

  it('loads the asset type and renders the form with asset form tab only (no license)', async () => {
    const w = mountIt()
    await flushPromises()
    expect(w.findComponent({ name: 'AssetTypeForm' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'AssetFormTab' }).exists()).toBe(true)
    expect(w.findAll('.pane').map((p) => p.text())).toEqual(['asset_form'])
    expect(w.vm.loading).toBe(false)
  })

  it('shows sync rule tab when both modules licensed and type is hardware, switching tabs renders SyncRuleList', async () => {
    licenseState.value = ['asset', 'cmdb']
    const w = mountIt()
    await flushPromises()
    expect(w.findAll('.pane').map((p) => p.text())).toContain('sync_rule')
    w.findComponent({ name: 'MTab' }).vm.$emit('change', 'sync_rule')
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'SyncRuleList' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'AssetFormTab' }).exists()).toBe(false)
  })

  it('hides sync rule tab for application CI types', async () => {
    licenseState.value = ['asset', 'cmdb']
    findValuePath.mockReturnValue(['CI', 'Application'])
    const w = mountIt()
    await flushPromises()
    expect(w.findAll('.pane').map((p) => p.text())).not.toContain('sync_rule')
    expect(findValuePath).toHaveBeenCalled()
  })

  it('cmdb module fetches relationship types, shows suggested relationship tab', async () => {
    resetRoute({ moduleName: 'cmdb', type: 'citype' })
    getRelationshipTypesApi.mockResolvedValueOnce({
      items: [{ id: 1, directName: 'a', inverseName: 'b', extra: 'x' }],
    })
    const w = mountIt()
    await flushPromises()
    expect(w.vm.relationshipTypes).toEqual([{ id: 1, directName: 'a', inverseName: 'b' }])
    expect(w.findAll('.pane').map((p) => p.text())).toContain('suggested_relationship')
    expect(w.findAll('.pane').map((p) => p.text())).toContain('ci_form')
    w.findComponent({ name: 'MTab' }).vm.$emit('change', 'suggested_relationship')
    await w.vm.$nextTick()
    const sr = w.findComponent({ name: 'SuggestedRelationship' })
    expect(sr.exists()).toBe(true)
    expect(sr.attributes('ci-id')).toBe('10')
  })

  it('redirects to 404 when loading the asset type fails', async () => {
    assetTypeApi.getAssetTypeApi.mockRejectedValueOnce(new Error('nf'))
    mountIt()
    await flushPromises()
    expect(routerSpies.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('skips config info fetch for missing or all ids', async () => {
    resetRoute({}, { id: 'all' })
    mountIt()
    await flushPromises()
    expect(cfgApi).not.toHaveBeenCalled()
    expect(assetTypeApi.getAssetTypeConfigInfoApi).not.toHaveBeenCalled()
  })

  it('update with redirect pushes to the list route and refreshes cache', async () => {
    const w = mountIt()
    await flushPromises()
    w.findComponent({ name: 'AssetTypeForm' }).vm.$emit('submit', { id: 10 })
    expect(w.vm.processing).toBe(true)
    await flushPromises()
    expect(assetTypeApi.updateAssetTypeApi).toHaveBeenCalledWith('asset', 'assettype', { id: 10 })
    expect(w.vm.defaultValue).toEqual({ id: 10, name: 'new' })
    expect(routerSpies.getModuleRoute).toHaveBeenCalledWith('asset-management', 'assettype', {
      query: expect.objectContaining({ moduleName: 'asset' }),
    })
    expect(routerSpies.push).toHaveBeenCalledWith({ name: 'test-route' })
    expect(w.vm.processing).toBe(false)
  })

  it('update failure resets processing and does not redirect', async () => {
    const w = mountIt()
    await flushPromises()
    // Rejected call: `then` callback never runs, only `finally` does. A raw thenable avoids an unhandled rejection from the source's un-caught chain.
    assetTypeApi.updateAssetTypeApi.mockReturnValueOnce({
      then: () => ({ finally: (fn) => fn() }),
    })
    w.vm.handleUpdateAssetType({ id: 10 })
    expect(w.vm.processing).toBe(false)
    expect(routerSpies.push).not.toHaveBeenCalled()
    expect(w.vm.processing).toBe(false)
  })

  it('cmdb update refreshes ci types cache', async () => {
    resetRoute({ moduleName: 'cmdb', type: 'citype' })
    const w = mountIt()
    await flushPromises()
    w.vm.handleUpdateAssetType({ id: 10 }, false)
    await flushPromises()
    expect(fetchCiTypes).toHaveBeenCalledWith({ force: true })
    expect(routerSpies.push).not.toHaveBeenCalled()
  })

  it('tabName query selects the initial tab and is stripped from the URL', async () => {
    const replaceState = vi.spyOn(window.history, 'replaceState').mockImplementation(() => {})
    Object.defineProperty(window, 'location', {
      value: { href: 'http://localhost/test?tabName=sync_rule&x=1' },
      writable: true,
    })
    resetRoute({ tabName: 'sync_rule' })
    const w = mountIt()
    expect(w.vm.currentTab).toBe('sync_rule')
    const url = replaceState.mock.calls[0][2]
    expect(String(url)).not.toContain('tabName')
    expect(String(url)).toContain('x=1')
    replaceState.mockRestore()
  })
})

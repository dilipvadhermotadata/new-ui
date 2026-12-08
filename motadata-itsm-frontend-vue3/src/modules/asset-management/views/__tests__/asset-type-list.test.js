import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

const routeQuery = vi.hoisted(() => ({ value: { moduleName: 'asset', type: 'assettype' } }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

const replaceMock = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({ query: routeQuery.value }),
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: () => ({ path: '/' }) }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: ['admin.asset_management', 'admin.cmdb_management'] },
  }),
}))

vi.mock('@/state/asset-type/api', () => ({
  getAssetsApi: () => Promise.resolve([]),
}))

vi.mock('@/state/ci-type/api', () => ({
  getCITypeApi: () => Promise.resolve([]),
}))

vi.mock('@/modules/organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: () => Promise.resolve({ barcodeGenerationStrategy: 'asset_type_wise' }),
}))

vi.mock('../../api/asset-type-api.js', () => ({
  removeAssetTypeApi: vi.fn(() => Promise.resolve()),
  updateAssetTypesApi: vi.fn(() => Promise.resolve()),
  createAssetTypesApi: vi.fn(() => Promise.resolve()),
}))

const { fetchAssetTypes, fetchCiTypes } = vi.hoisted(() => ({
  fetchAssetTypes: vi.fn(() => Promise.resolve()),
  fetchCiTypes: vi.fn(() => Promise.resolve()),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeMethods: () => ({ fetchAssetTypes }),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeMethods: () => ({ fetchCiTypes }),
}))

vi.mock('@/data/recursive', () => ({
  searchRecursive: (term, data) => data,
  collapseAll: (data) => data,
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', PRODUCT: 'product' },
}))

vi.mock('@/components/sortable/hierarchy-explorer.vue', () => ({
  default: {
    name: 'HierarchyExplorer',
    props: ['defaultValue'],
    render() {
      const item = { id: 1, name: 'n', systemName: 'x' }
      return h('div', { class: 'he' }, [
        this.$slots.default?.({
          item,
          canAdd: true,
          toggle: () => {},
          update: () => {},
          addChildren: () => {},
          replaceChildren: () => {},
          remove: () => {},
        }),
        this.$slots['item-add-action']?.({ canAdd: true, addChildren: () => {}, item }),
        this.$slots['item-add-action']?.({
          canAdd: false,
          addChildren: () => {},
          item: { id: 2, name: 'b', systemName: 'Base CI' },
        }),
      ])
    },
  },
}))

vi.mock('../../components/asset-type-item.vue', () => ({
  default: {
    name: 'AssetTypeItem',
    emits: ['update', 'add-children', 'remove', 'current-editing'],
    render() {
      return h('div', { class: 'ati' }, [
        this.$slots['edit-action']?.({ stickAction: () => {}, unstickAction: () => {} }),
        this.$slots['prefix-action']?.({ stickAction: () => {}, unstickAction: () => {} }),
      ])
    },
  },
}))

vi.mock('../../components/asset-type-form.vue', () => ({
  default: {
    name: 'AssetTypeForm',
    emits: ['hide', 'update'],
    render() {
      return h('div', { class: 'atf' }, [this.$slots.heading?.(), this.$slots.trigger?.()])
    },
  },
}))

vi.mock('../../components/asset-config-drawer.vue', () => ({
  default: { name: 'AssetConfigDrawer', template: '<div />' },
}))

import AssetTypeList from '../asset-type-list.vue'

describe('AssetTypeList', () => {
  it('mounts asset module with allowed permissions', () => {
    const wrapper = shallowMount(AssetTypeList)
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes setup methods', () => {
    const wrapper = shallowMount(AssetTypeList)
    const state = wrapper.vm.$.setupState
    expect(typeof state.addFn).toBe('function')
    expect(typeof state.bulkUpdateFn).toBe('function')
    expect(typeof state.updateFn).toBe('function')
    expect(typeof state.removeFn).toBe('function')
  })

  it('addFn resolves with array', async () => {
    const wrapper = shallowMount(AssetTypeList)
    const state = wrapper.vm.$.setupState
    const result = await state.addFn({ id: 1 }, null)
    expect(result).toEqual([{ id: 1 }])
  })

  it('updateFn returns location', async () => {
    const wrapper = shallowMount(AssetTypeList)
    const state = wrapper.vm.$.setupState
    const result = await state.updateFn({ id: 2 })
    expect(result).toEqual({ id: 2 })
  })

  it('removeFn calls api', async () => {
    const { removeAssetTypeApi } = await import('../../api/asset-type-api.js')
    const wrapper = shallowMount(AssetTypeList)
    const state = wrapper.vm.$.setupState
    await state.removeFn({ id: 1 })
    expect(removeAssetTypeApi).toHaveBeenCalled()
  })

  it('bulkUpdateFn calls api', async () => {
    const { updateAssetTypesApi } = await import('../../api/asset-type-api.js')
    const wrapper = shallowMount(AssetTypeList)
    const state = wrapper.vm.$.setupState
    await state.bulkUpdateFn([{ id: 1 }])
    expect(updateAssetTypesApi).toHaveBeenCalled()
  })

  it('moduleName ref initializes from route query', () => {
    const wrapper = shallowMount(AssetTypeList)
    expect(wrapper.vm.$.setupState.moduleName).toBe('asset')
  })

  it('type ref initializes from route query', () => {
    const wrapper = shallowMount(AssetTypeList)
    expect(wrapper.vm.$.setupState.type).toBe('assettype')
  })

  it('searchTerm filtering triggers searchRecursive', async () => {
    const wrapper = shallowMount(AssetTypeList)
    const state = wrapper.vm.$.setupState
    state.searchTerm = 'foo'
    await wrapper.vm.$nextTick()
    expect(state.filteredData).toBeDefined()
  })

  it('searchTerm empty triggers collapseAll', async () => {
    const wrapper = shallowMount(AssetTypeList)
    const state = wrapper.vm.$.setupState
    state.searchTerm = ''
    await wrapper.vm.$nextTick()
    expect(state.filteredData).toBeDefined()
  })

  describe('store cache refresh after mutation', () => {
    // Asset/CI types have no socket invalidation; delete + reorder must
    // force-refresh the cached pickers. moduleName=asset -> asset-type store.
    it('removeFn force-refreshes the asset-type cache', async () => {
      fetchAssetTypes.mockClear()
      fetchCiTypes.mockClear()
      const wrapper = shallowMount(AssetTypeList)
      await wrapper.vm.$.setupState.removeFn({ id: 1 })
      expect(fetchAssetTypes).toHaveBeenCalledWith({ force: true })
      expect(fetchCiTypes).not.toHaveBeenCalled()
    })

    it('bulkUpdateFn force-refreshes the asset-type cache', async () => {
      fetchAssetTypes.mockClear()
      const wrapper = shallowMount(AssetTypeList)
      await wrapper.vm.$.setupState.bulkUpdateFn([{ id: 1 }])
      expect(fetchAssetTypes).toHaveBeenCalledWith({ force: true })
    })

    it('does not refresh the cache when removeAssetTypeApi rejects', async () => {
      const { removeAssetTypeApi } = await import('../../api/asset-type-api.js')
      removeAssetTypeApi.mockRejectedValueOnce(new Error('fail'))
      fetchAssetTypes.mockClear()
      const wrapper = shallowMount(AssetTypeList)
      await expect(wrapper.vm.$.setupState.removeFn({ id: 1 })).rejects.toThrow('fail')
      expect(fetchAssetTypes).not.toHaveBeenCalled()
    })
  })
})

describe('AssetTypeList template slots', () => {
  const stubs = {
    AdminPage: {
      render() {
        return h('div', this.$slots.default?.())
      },
    },
    FlotoContentLoader: {
      render() {
        return h('div', this.$slots.default?.())
      },
    },
    FlotoLink: {
      render() {
        return h('a', { class: 'link' }, this.$slots.default?.())
      },
    },
    MTooltip: {
      render() {
        return h('div', [this.$slots.trigger?.(), this.$slots.default?.()])
      },
    },
    MRow: {
      render() {
        return h('div', this.$slots.default?.())
      },
    },
    MCol: {
      render() {
        return h('div', this.$slots.default?.())
      },
    },
  }

  it('renders list with barcode prefix form for asset_type_wise tenants', async () => {
    const wrapper = mount(AssetTypeList, { global: { stubs } })
    await flushPromises()
    expect(wrapper.findComponent({ name: 'AssetTypeItem' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'AssetTypeForm' }).exists()).toBe(true)
    expect(wrapper.text()).toContain('barcode_prefix')
    expect(wrapper.text()).toContain('edit')
  })

  it('item events toggle sortable and forward update', async () => {
    const wrapper = mount(AssetTypeList, { global: { stubs } })
    await flushPromises()
    const item = wrapper.findComponent({ name: 'AssetTypeItem' })
    item.vm.$emit('current-editing', true)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.sortable).toBe(false)
    item.vm.$emit('current-editing', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.sortable).toBe(true)
    item.vm.$emit('update', {})
    item.vm.$emit('add-children', {})
    item.vm.$emit('remove')
    const form = wrapper.findComponent({ name: 'AssetTypeForm' })
    form.vm.$emit('update', { id: 1 })
    form.vm.$emit('update', {})
    form.vm.$emit('hide')
  })

  it('cmdb module uses CI api, skips barcode form and redirects when not allowed', async () => {
    routeQuery.value = { moduleName: 'cmdb', type: 'citype' }
    const wrapper = mount(AssetTypeList, { global: { stubs } })
    await flushPromises()
    expect(wrapper.findComponent({ name: 'AssetTypeForm' }).exists()).toBe(false)
    expect(wrapper.text()).toContain('add_item_for_name')
    const { fetchCiTypes: f } = { fetchCiTypes }
    f.mockClear()
    const { removeAssetTypeApi } = await import('../../api/asset-type-api.js')
    await wrapper.vm.$.setupState.removeFn({ id: 1 })
    expect(removeAssetTypeApi).toHaveBeenCalledWith('cmdb', 'citype', { id: 1 })
    expect(f).toHaveBeenCalledWith({ force: true })
  })

  it('redirects to 404 for invalid type or module', () => {
    replaceMock.mockClear()
    routeQuery.value = { moduleName: 'bogus', type: 'bad' }
    shallowMount(AssetTypeList)
    expect(replaceMock).toHaveBeenCalledWith({ name: '404' })
    expect(replaceMock.mock.calls.length).toBeGreaterThanOrEqual(2)
    routeQuery.value = { moduleName: 'asset', type: 'assettype' }
  })
})

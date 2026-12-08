import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  })),
}))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', ASSET_HARDWARE: 'asset_hardware' },
}))
vi.mock('@/state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => ({ availableModules: ['asset', 'cmdb'] })),
}))
vi.mock('../../api/warranty-sync-api', () => ({
  getWarrantySyncSearchApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  toggleEnableApi: vi.fn(() => Promise.resolve({})),
  deleteWarrantySyncApi: vi.fn(() => Promise.resolve()),
  updateWarrantySyncApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@/modules/asset-management/components/warranty-sync/history-drawer.vue', () => ({
  default: { template: '<div />', name: 'WarrantySyncHistoryDrawer' },
}))
vi.mock('@/modules/asset-management/components/warranty-sync/schedule-drawer.vue', () => ({
  default: { template: '<div />', name: 'WarrantySyncScheduleDrawer' },
}))

import WarrantySyncList from '../../views/warranty-sync-list.vue'
import {
  getWarrantySyncSearchApi,
  toggleEnableApi,
  deleteWarrantySyncApi,
  updateWarrantySyncApi,
} from '../../api/warranty-sync-api'

describe('WarrantySyncList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(WarrantySyncList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('searchTerm starts as empty string', () => {
    const wrapper = shallowMount(WarrantySyncList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('hasAssetModule returns true', () => {
    const wrapper = shallowMount(WarrantySyncList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.hasAssetModule).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(WarrantySyncList, {
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('enabled')
    expect(keys).toContain('actions')
  })
})

describe('WarrantySyncList slots and handlers', () => {
  const item = { id: 3, name: 'Sync A', description: 'Desc A', enabled: true }
  const fns = { update: vi.fn(), remove: vi.fn(), refreshList: vi.fn() }
  const CrudStub = {
    name: 'FlotoCrudContainer',
    methods: { refreshCurrentPage: vi.fn() },
    template:
      '<div><slot name="add-controls" :refreshList="fns.refreshList" /><slot name="name" :item="item" /><slot name="description" :item="item" /><slot name="enabled" :item="item" :update="fns.update" /><slot name="actions" :item="item" :remove="fns.remove" :refreshList="fns.refreshList" /></div>',
    data: () => ({ item, fns }),
  }
  const mountList = () =>
    mount(WarrantySyncList, {
      global: {
        plugins: [createPinia()],
        stubs: {
          AdminPage: { template: '<div><slot /></div>' },
          FlotoCrudContainer: CrudStub,
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders row cells', () => {
    const wrapper = mountList()
    expect(wrapper.text()).toContain('Sync A')
    expect(wrapper.text()).toContain('Desc A')
    expect(wrapper.text()).toContain('create_warranty_sync')
    expect(wrapper.text()).toContain('duplicate')
  })

  it('search input updates searchTerm and enterKey refreshes list', async () => {
    const wrapper = mountList()
    const input = wrapper.findComponent({ name: 'MInput' })
    input.vm.$emit('update:modelValue', 'abc')
    input.vm.$emit('enterKey')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.searchTerm).toBe('abc')
    expect(fns.refreshList).toHaveBeenCalled()
  })

  it('switch change calls update with inverted disabled flag', () => {
    const wrapper = mountList()
    wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change', false)
    expect(fns.update).toHaveBeenCalledWith({ ...item, disabled: true })
  })

  it('delete button confirm calls remove; schedule drawer refresh refreshes list', () => {
    const wrapper = mountList()
    wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(fns.remove).toHaveBeenCalled()
    wrapper.findComponent({ name: 'WarrantySyncScheduleDrawer' }).vm.$emit('refresh')
    expect(fns.refreshList).toHaveBeenCalled()
  })

  it('getWarrantySync builds filters with search term and licensed modules', async () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    await state.getWarrantySync(10, 0)
    expect(getWarrantySyncSearchApi).toHaveBeenLastCalledWith(
      { applicableModules: ['asset_hardware', 'cmdb'] },
      10,
      0
    )
    state.searchTerm = 'foo'
    await state.getWarrantySync(5, 5)
    expect(getWarrantySyncSearchApi).toHaveBeenLastCalledWith(
      { name: 'foo', applicableModules: ['asset_hardware', 'cmdb'] },
      5,
      5
    )
  })

  it('toggle and update handlers call the right APIs', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    state.updateToggleWarrantySync({ id: 9, disabled: true })
    expect(toggleEnableApi).toHaveBeenCalledWith(9, { disabled: true })
    state.updateWarrantySync({ id: 9 })
    expect(updateWarrantySyncApi).toHaveBeenCalledWith({ id: 9 })
  })

  it('deleteWarrantySync deletes, refreshes current page and returns data', async () => {
    deleteWarrantySyncApi.mockResolvedValueOnce('ok')
    const wrapper = mountList()
    const refresh = vi.fn()
    wrapper.vm.$.setupState.listRef = { refreshCurrentPage: refresh }
    const result = await wrapper.vm.$.setupState.deleteWarrantySync({ id: 4 })
    expect(deleteWarrantySyncApi).toHaveBeenCalledWith({ id: 4 })
    expect(refresh).toHaveBeenCalled()
    expect(result).toBe('ok')
  })

  it('deleteWarrantySync propagates API rejection without refreshing', async () => {
    deleteWarrantySyncApi.mockRejectedValueOnce(new Error('nope'))
    const wrapper = mountList()
    const refresh = vi.fn()
    wrapper.vm.$.setupState.listRef = { refreshCurrentPage: refresh }
    await expect(wrapper.vm.$.setupState.deleteWarrantySync({ id: 4 })).rejects.toThrow('nope')
    expect(refresh).not.toHaveBeenCalled()
  })
})

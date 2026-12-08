import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('../../../api/application-stability-monitoring', () => ({
  getCacheInfoApi: vi.fn(() => Promise.resolve({ items: [] })),
  clearCacheInfoApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock(
  '@/modules/support-console/components/application-stability-type-tabs/view-stats-drawer.vue',
  () => ({
    default: { name: 'ViewStatsDrawer', template: '<div class="stub-ViewStatsDrawer" />' },
  })
)

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CacheInfoTab from '../cache-info-tab.vue'
import { getCacheInfoApi, clearCacheInfoApi } from '../../../api/application-stability-monitoring'

describe('CacheInfoTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(CacheInfoTab, {
      props: { type: 'cache' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = shallowMountWithPlugins(CacheInfoTab, {
      props: { type: 'cache' },
    })
    expect(wrapper.html()).toContain('stub-FlotoCrudContainer')
  })

  it('renders ViewStatsDrawer component', () => {
    const wrapper = shallowMountWithPlugins(CacheInfoTab, {
      props: { type: 'cache' },
    })
    expect(
      wrapper.html().includes('stub-ViewStatsDrawer') ||
        wrapper.html().includes('view-stats-drawer') ||
        wrapper.findComponent({ name: 'ViewStatsDrawer' }).exists()
    ).toBe(true)
  })

  it('viewingResource is initially null', () => {
    const wrapper = shallowMountWithPlugins(CacheInfoTab, {
      props: { type: 'cache' },
    })
    expect(wrapper.vm.$.setupState.viewingResource).toBeNull()
  })

  it('tableColumns has required keys', () => {
    const wrapper = shallowMountWithPlugins(CacheInfoTab, {
      props: { type: 'cache' },
    })
    const cols = wrapper.vm.$.setupState.tableColumns
    const keys = cols.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('memoryCostInKb')
    expect(keys).toContain('count')
    expect(keys).toContain('action')
  })

  it('getCacheInfo calls getCacheInfoApi', async () => {
    const wrapper = shallowMountWithPlugins(CacheInfoTab, {
      props: { type: 'cache' },
    })
    await wrapper.vm.$.setupState.getCacheInfo()
    expect(getCacheInfoApi).toHaveBeenCalled()
  })

  it('updateCacheInfo calls clearCacheInfoApi with item name', async () => {
    const wrapper = shallowMountWithPlugins(CacheInfoTab, {
      props: { type: 'cache' },
    })
    // Provide a mock listRef so refresh() doesn't throw
    const state = wrapper.vm.$.setupState
    state.listRef = { refresh: vi.fn() }
    const item = { name: 'user-cache', memoryCostInKb: 100, count: 50 }
    await state.updateCacheInfo(item)
    expect(clearCacheInfoApi).toHaveBeenCalledWith('user-cache')
  })

  it('renders outer container', () => {
    const wrapper = shallowMountWithPlugins(CacheInfoTab, {
      props: { type: 'cache' },
    })
    expect(wrapper.html()).toContain('my-4 flex flex-col')
  })

  it('accepts different type values', () => {
    const wrapper = shallowMountWithPlugins(CacheInfoTab, {
      props: { type: 'application' },
    })
    expect(wrapper.exists()).toBe(true)
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['request', 'project'] },
  })),
}))

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: vi.fn(() => ({
    getShortcutsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    createShortcutApi: vi.fn().mockResolvedValue({ id: 1 }),
    updateShortcutApi: vi.fn().mockResolvedValue({ id: 1 }),
    deleteShortcutApi: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@/modules/dashboard/components/shortcut-form.vue', () => ({
  default: { name: 'ShortcutForm', template: '<div />', props: ['value', 'resetForm', 'disabled'] },
}))

vi.mock('@/modules/dashboard/components/privacy-filter.vue', () => ({
  default: { name: 'PrivacyFilter', template: '<div />', props: ['modelValue'] },
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', PROJECT: 'project', ASSET: 'asset' },
}))

import ShortcutSelector from '../shortcut-selector.vue'

const dashboardContext = { availableModules: ['request'] }

describe('ShortcutSelector', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(ShortcutSelector, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with empty searchTerm and all privacyFilter', () => {
    const wrapper = shallowMountWithPlugins(ShortcutSelector, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.searchTerm).toBe('')
    expect(wrapper.vm.privacyFilter).toBe('all')
  })

  it('fetchShortcuts calls getShortcutsApi with correct params', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getShortcutsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getShortcutsApi, createShortcutApi: vi.fn(), updateShortcutApi: vi.fn(), deleteShortcutApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(ShortcutSelector, {
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.searchTerm = 'test'
    wrapper.vm.privacyFilter = 'predefined'
    await wrapper.vm.fetchShortcuts(10, 0)

    expect(getShortcutsApi).toHaveBeenCalledWith(
      { name: 'test', privacyFilter: 'predefined' },
      10, 0
    )
  })

  it('fetchShortcuts passes null privacyFilter when all selected', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getShortcutsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getShortcutsApi, createShortcutApi: vi.fn(), updateShortcutApi: vi.fn(), deleteShortcutApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(ShortcutSelector, {
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.fetchShortcuts(10, 0)
    expect(getShortcutsApi).toHaveBeenCalledWith(
      { name: '', privacyFilter: null },
      10, 0
    )
  })

  it('selectionChange filters out already-selected items', () => {
    const wrapper = shallowMountWithPlugins(ShortcutSelector, {
      props: { defaultSelected: [1, 2] },
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.selectionChange([{ id: 1 }, { id: 3 }])
    expect(wrapper.emitted('selection-change')[0][0]).toEqual([{ id: 3 }])
  })

  it('createShortcut emits item-updated with result', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const createShortcutApi = vi.fn().mockResolvedValue({ id: 1, name: 'SC' })
    vi.mocked(useDashboardApi).mockReturnValue({
      getShortcutsApi: vi.fn(), createShortcutApi, updateShortcutApi: vi.fn(), deleteShortcutApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(ShortcutSelector, {
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.createShortcut({ name: 'SC' })
    expect(wrapper.emitted('item-updated')[0][0]).toEqual({ id: 1, name: 'SC' })
  })

  it('updateShortcut emits item-updated with result', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateShortcutApi = vi.fn().mockResolvedValue({ id: 1, name: 'Updated' })
    vi.mocked(useDashboardApi).mockReturnValue({
      getShortcutsApi: vi.fn(), createShortcutApi: vi.fn(), updateShortcutApi, deleteShortcutApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(ShortcutSelector, {
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.updateShortcut({ id: 1 })
    expect(wrapper.emitted('item-updated')[0][0]).toEqual({ id: 1, name: 'Updated' })
  })

  it('defaultShortcut uses request module when available', () => {
    const wrapper = shallowMountWithPlugins(ShortcutSelector, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.defaultShortcut.moduleName).toBe('request')
  })
})

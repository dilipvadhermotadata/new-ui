import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))

const getWidgetsApi = vi.fn()
const getKpisApi = vi.fn()
const getShortcutsApi = vi.fn()
const deleteKpiApi = vi.fn()
const restoreKpisApi = vi.fn()

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: vi.fn(() => ({
    getWidgetsApi,
    getKpisApi,
    getShortcutsApi,
    deleteWidgetApi: vi.fn().mockResolvedValue({}),
    deleteKpiApi,
    deleteShortcutApi: vi.fn().mockResolvedValue({}),
    restoreWidgetsApi: vi.fn(),
    restoreKpisApi,
    restoreShortcutsApi: vi.fn(),
  })),
}))

import WidgetLibrary from '../widget-library.vue'

const dashboardContext = { availableModules: ['request', 'asset'] }

const mount = (props = {}) =>
  shallowMountWithPlugins(WidgetLibrary, {
    props,
    global: { provide: { dashboardContext } },
  })

describe('WidgetLibrary', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getWidgetsApi.mockResolvedValue({ items: [{ id: 1, name: 'Backlog' }], total: 1 })
    getKpisApi.mockResolvedValue({ items: [{ id: 2, name: 'Open Requests' }], total: 1 })
    getShortcutsApi.mockResolvedValue({ items: [{ id: 3, name: 'My P1s' }], total: 1 })
    deleteKpiApi.mockResolvedValue({})
  })

  const openKpis = async (wrapper) => {
    wrapper.vm.activeType = 'kpi'
    await flushPromises()
  }

  it('fetches only the open tab, tagging each item with its type and key', async () => {
    const wrapper = mount()
    await flushPromises()
    expect(getWidgetsApi).toHaveBeenCalledTimes(1)
    expect(getKpisApi).not.toHaveBeenCalled()
    expect(getShortcutsApi).not.toHaveBeenCalled()
    expect(wrapper.vm.items.map((i) => i.key)).toEqual(['widget:1'])
    expect(wrapper.vm.chips.map((c) => c.count)).toEqual([1, undefined, undefined])
  })

  it('a tab fetches its list once, on first open', async () => {
    const wrapper = mount()
    await flushPromises()
    await openKpis(wrapper)
    expect(wrapper.vm.groups.map((g) => g.key)).toEqual(['kpi'])

    wrapper.vm.activeType = 'widget'
    await flushPromises()
    await openKpis(wrapper)
    expect(getWidgetsApi).toHaveBeenCalledTimes(1)
    expect(getKpisApi).toHaveBeenCalledTimes(1)
  })

  it('adding a row emits that item', async () => {
    const wrapper = mount()
    await flushPromises()
    await openKpis(wrapper)
    const kpi = wrapper.vm.items.find((i) => i.type === 'kpi')

    wrapper.vm.add(kpi)
    expect(wrapper.emitted('add')[0][0]).toEqual(kpi)
  })

  it('marks a dashlet already on the board', async () => {
    const wrapper = mount({ placedKeys: ['kpi:2'] })
    await flushPromises()
    await openKpis(wrapper)
    const kpi = wrapper.vm.items.find((i) => i.type === 'kpi')
    const widget = wrapper.vm.items.find((i) => i.type === 'widget')

    expect(wrapper.vm.isOnDashboard(kpi)).toBe(true)
    expect(wrapper.vm.isOnDashboard(widget)).toBe(false)
  })

  it('row actions drop add once placed and edit when not editable', async () => {
    const wrapper = mount({ placedKeys: ['kpi:2'] })
    await flushPromises()
    await openKpis(wrapper)
    const keys = (item) => wrapper.vm.rowActions(item).map((a) => a.key)
    const kpi = wrapper.vm.items.find((i) => i.type === 'kpi')
    const widget = wrapper.vm.items.find((i) => i.type === 'widget')

    expect(keys(kpi)).toEqual(['duplicate', 'edit'])
    expect(keys({ ...widget, canEdit: false })).toEqual(['add', 'duplicate'])
  })

  it('a filter change refetches the open tab, drops other cached tabs and stale responses', async () => {
    const wrapper = mount()
    await flushPromises()
    await openKpis(wrapper)

    let resolveStale
    getKpisApi.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveStale = resolve
      })
    )
    wrapper.vm.currentModule = 'request'
    await flushPromises()

    await wrapper.setProps({ privacy: 'predefined' })
    await flushPromises()

    resolveStale({ items: [{ id: 99, name: 'stale' }], total: 1 })
    await flushPromises()

    expect(wrapper.vm.items.some((i) => i.id === 99)).toBe(false)
    expect(wrapper.vm.items.some((i) => i.type === 'widget')).toBe(false)
    expect(getKpisApi).toHaveBeenLastCalledWith(
      { name: undefined, moduleName: 'request', privacyFilter: 'predefined' },
      50,
      0
    )
  })

  it('load more pages the open tab from its own cursor', async () => {
    getKpisApi.mockResolvedValue({ items: [{ id: 2, name: 'Open Requests' }], total: 3 })
    const wrapper = mount()
    await flushPromises()
    expect(wrapper.vm.hasMore).toBe(false)

    await openKpis(wrapper)
    expect(wrapper.vm.hasMore).toBe(true)
    getKpisApi.mockResolvedValue({ items: [{ id: 4, name: 'MTTR' }], total: 3 })
    await wrapper.vm.loadMore()
    await flushPromises()

    expect(getWidgetsApi).toHaveBeenCalledTimes(1)
    expect(getKpisApi).toHaveBeenLastCalledWith(expect.any(Object), 50, 1)
    expect(wrapper.vm.items.map((i) => i.key)).toContain('kpi:4')
    expect(wrapper.vm.hasMore).toBe(true)
  })

  it('deleting a row archives it and drops it from the list', async () => {
    const wrapper = mount()
    await flushPromises()
    await openKpis(wrapper)
    const kpi = wrapper.vm.items.find((i) => i.type === 'kpi')

    await wrapper.vm.remove(kpi)
    await flushPromises()

    expect(deleteKpiApi).toHaveBeenCalledWith({ id: 2 }, { permanent: false })
    expect(wrapper.vm.items.some((i) => i.key === 'kpi:2')).toBe(false)
    expect(wrapper.vm.totals.kpi).toBe(0)
    expect(wrapper.vm.hasMore).toBe(false)
  })

  it('the archived tab lists removed items, restores them and deletes for good', async () => {
    restoreKpisApi.mockResolvedValue({ successIds: [2], failerIds: [] })
    const wrapper = mount({ privacy: 'archived' })
    await flushPromises()
    await openKpis(wrapper)

    expect(getKpisApi).toHaveBeenCalledWith(
      expect.objectContaining({ privacyFilter: 'archived' }),
      50,
      0
    )
    const kpi = wrapper.vm.items.find((i) => i.type === 'kpi')
    expect(wrapper.vm.rowActions(kpi).map((a) => a.key)).toEqual(['restore'])

    await wrapper.vm.rowActions(kpi)[0].run()
    await flushPromises()
    expect(restoreKpisApi).toHaveBeenCalledWith([2])
    expect(wrapper.vm.items.some((i) => i.key === 'kpi:2')).toBe(false)

    const widget = wrapper.vm.items.find((i) => i.type === 'widget')
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    await wrapper.vm.remove(widget)
    expect(useDashboardApi.mock.results.at(-1).value.deleteWidgetApi).toHaveBeenCalledWith(
      { id: 1 },
      { permanent: true }
    )
  })
})

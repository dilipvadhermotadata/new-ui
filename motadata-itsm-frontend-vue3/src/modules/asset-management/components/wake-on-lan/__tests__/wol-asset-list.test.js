import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const getModuleRoute = vi.fn((m, n) => ({ name: n }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('@/utils/id', () => ({ generateId: () => 'gen-id' }))

vi.mock('@/data/form', () => ({
  getOperatorMaps: () => ({ listCaseInsensitive: [{ value: 'in' }] }),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: () => ({ quals: [] }),
  transformSearchCriteriaForServer: (m, c) => ({ ...c, _m: m }),
}))

vi.mock('@/filters/datetime', () => ({ default: (x) => `dt:${x}` }))

vi.mock('@/modules/computer/components/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div />' },
}))
vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

const getComputersApi = vi.fn(() => Promise.resolve([]))
vi.mock('../../../api/wake-on-lan-api.js', () => ({
  getComputersApi: (...a) => getComputersApi(...a),
}))

vi.mock('@/constants', () => ({
  default: { ASSET_HARDWARE: 'asset_hardware' },
}))

import WolAssetList from '../wol-asset-list.vue'

describe('WolAssetList', () => {
  it('mounts', () => {
    const w = shallowMount(WolAssetList)
    expect(w.exists()).toBe(true)
  })

  it('tableColumns contains expected keys', () => {
    const w = shallowMount(WolAssetList, { props: { hasActions: true } })
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('macAddress')
    expect(keys).toContain('actions')
  })

  it('tableColumns excludes hidden columns', () => {
    const w = shallowMount(WolAssetList, {
      props: { hiddenColumns: ['ipAddress', 'hostName'] },
    })
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('ipAddress')
    expect(keys).not.toContain('hostName')
  })

  it('applyCriteria sets searchCriterias and refreshes', () => {
    const w = shallowMount(WolAssetList)
    const refresh = vi.fn()
    w.vm.$.setupState.applyCriteria({ quals: [{ a: 1 }] }, refresh)
    expect(w.vm.$.setupState.searchCriterias).toEqual({ quals: [{ a: 1 }] })
    expect(refresh).toHaveBeenCalled()
  })

  it('handleDelete emits delete event', () => {
    const w = shallowMount(WolAssetList)
    w.vm.$.setupState.handleDelete([1, 2])
    expect(w.emitted('delete')[0][0]).toEqual([1, 2])
  })

  it('deleteComputerFn uses deleteFn prop if provided', async () => {
    const deleteFn = vi.fn(() => Promise.resolve())
    const w = shallowMount(WolAssetList, { props: { deleteFn } })
    await w.vm.$.setupState.deleteComputerFn({ id: 1 })
    expect(deleteFn).toHaveBeenCalledWith({ id: 1 })
  })

  it('deleteComputerFn resolves empty when no deleteFn', async () => {
    const w = shallowMount(WolAssetList)
    const r = await w.vm.$.setupState.deleteComputerFn({ id: 1 })
    expect(r).toEqual({})
  })

  it('fetchAssetsFn appends excludedIds qual', async () => {
    getComputersApi.mockClear()
    const w = shallowMount(WolAssetList, { props: { excludedIds: [10, 11] } })
    await w.vm.$.setupState.fetchAssetsFn(10, 0)
    const arg = getComputersApi.mock.calls[0][0]
    expect(arg.quals.length).toBeGreaterThan(0)
  })

  it('fetchAssetsFn appends ids and assetTypeIds quals', async () => {
    getComputersApi.mockClear()
    const w = shallowMount(WolAssetList, { props: { ids: [1], assetTypeIds: [2] } })
    await w.vm.$.setupState.fetchAssetsFn(5, 0)
    expect(getComputersApi).toHaveBeenCalled()
  })

  it('fetchAssetsFn uses fetchFn prop when provided', async () => {
    const fetchFn = vi.fn(() => Promise.resolve([]))
    const w = shallowMount(WolAssetList, { props: { fetchFn } })
    await w.vm.$.setupState.fetchAssetsFn(5, 0)
    expect(fetchFn).toHaveBeenCalled()
  })

  it('stickActionFor and unStickActionFor manage actionSticked', () => {
    const w = shallowMount(WolAssetList)
    w.vm.$.setupState.stickActionFor({ id: 5 })
    expect(w.vm.$.setupState.actionSticked).toContain(5)
    w.vm.$.setupState.unStickActionFor({ id: 5 })
    expect(w.vm.$.setupState.actionSticked).not.toContain(5)
  })

  it('refresh delegates to list.refresh', () => {
    const w = shallowMount(WolAssetList)
    const r = vi.fn()
    w.vm.$.setupState.list = { refresh: r }
    w.vm.$.setupState.refresh()
    expect(r).toHaveBeenCalled()
  })
})

import { mount } from '@vue/test-utils'
import { h } from 'vue'

describe('WolAssetList slots', () => {
  const item = {
    id: 4,
    name: 'pc',
    assetTypeId: 1,
    ipAddress: '1.1.1.1',
    hostName: 'h',
    macAddress: 'aa',
    subnetMask: '255',
    wolStatus: 'ok',
    wolRemark: 'r',
    lastUpdatedOn: 100,
  }
  const remove = vi.fn()
  const refreshList = vi.fn()
  const keys = [
    'name',
    'assetTypeId',
    'ipAddress',
    'hostName',
    'macAddress',
    'subnetMask',
    'wolStatus',
    'wolRemark',
    'lastUpdatedOn',
    'actions',
  ]
  const Crud = {
    name: 'FlotoCrudContainer',
    render() {
      const s = this.$slots
      return h('div', [
        s['add-controls']?.({ refreshList }),
        s['bulk-actions']?.({ selected: [1] }),
        s.form?.(),
        ...keys.map((k) => s[k]?.({ item, remove })),
        s.default?.({}),
      ])
    },
  }
  const mountIt = (props = {}, slots = {}) =>
    mount(WolAssetList, {
      props,
      slots,
      global: {
        stubs: {
          FlotoCrudContainer: Crud,
          FlotoSearchBar: true,
          FlotoAssetTypePicker: true,
          FlotoDeleteBtn: true,
          BulkActions: true,
          ResourceListTitle: true,
        },
      },
    })

  it('renders cell values and datetime filter', () => {
    const w = mountIt()
    expect(w.text()).toContain('1.1.1.1')
    expect(w.text()).toContain('dt:100')
    expect(w.text()).toContain('ok')
  })

  it('renders placeholders when values empty', () => {
    const saved = { ...item }
    Object.assign(item, {
      ipAddress: '',
      hostName: '',
      macAddress: '',
      subnetMask: '',
      wolStatus: '',
      wolRemark: '',
      lastUpdatedOn: 0,
    })
    const w = mountIt()
    expect(w.text().split('---').length - 1).toBe(7)
    Object.assign(item, saved)
  })

  it('searchable search bar change applies criteria', () => {
    const w = mountIt({ searchable: true })
    w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { quals: [9] })
    expect(refreshList).toHaveBeenCalled()
    expect(w.vm.$.setupState.searchCriterias).toEqual({ quals: [9] })
  })

  it('bulk actions delete bubbles up as delete event', () => {
    const w = mountIt({ allowBulkAction: true })
    w.findComponent({ name: 'BulkActions' }).vm.$emit('delete', [5])
    expect(w.emitted('delete')[0][0]).toEqual([5])
  })

  it('action slot override receives stick helpers, delete btn confirms remove', () => {
    const w = mountIt({ hasActions: true })
    w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(remove).toHaveBeenCalled()
  })

  it('custom action slot can stick and unstick', () => {
    let scope
    const w = mountIt(
      { hasActions: true },
      {
        action: (s) => {
          scope = s
          return h('b')
        },
      }
    )
    scope.stickAction()
    expect(w.vm.$.setupState.actionSticked).toContain(4)
    scope.unstickAction()
    expect(w.vm.$.setupState.actionSticked).not.toContain(4)
  })
})

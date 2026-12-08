import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: { AGENT: 'agent' },
}))

vi.mock('@/filters/datetime.js', () => ({ default: (v) => `dt(${v})` }))
vi.mock('@/filters/duration.js', () => ({ default: (v) => `dur(${v})` }))
vi.mock('@/filters/timeago.js', () => ({ default: (v) => `ago(${v})` }))

vi.mock('@/utils/id', () => ({ generateId: () => 'gen-id' }))

vi.mock('@/data/qualification', () => ({
  dropdownTypeMap: { mobile_platform: () => ({ options: [] }) },
}))

vi.mock('@/data/form', () => ({
  getOperatorMaps: () => ({ list: [] }),
}))

vi.mock('@/components/search/sources', () => ({
  mobileAgentExcludeSearchParams: [],
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriaForServer: (m, q) => ({ q }),
}))

const getMobileAgentsApi = vi.fn(() => Promise.resolve([]))
const deleteDiscoveryAgentsApi = vi.fn(() => Promise.resolve())

vi.mock('../../../api/discovery-agents-api', () => ({
  getMobileAgentsApi: (...a) => getMobileAgentsApi(...a),
  deleteDiscoveryAgentsApi: (...a) => deleteDiscoveryAgentsApi(...a),
}))

vi.mock('../bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div />' },
}))

vi.mock('../mobile-agent-settings-drawer.vue', () => ({
  default: { name: 'MobileAgentSettingsDrawer', template: '<div />' },
}))

const downloadApi = vi.fn(() => Promise.resolve('ok'))
const buildGridDownloadPayload = vi.fn((a) => ({ built: a }))
vi.mock('@/modules/reports/reports-api', () => ({ downloadApi: (...a) => downloadApi(...a) }))
vi.mock('@/modules/asset-management/helpers/grid-download', () => ({
  buildGridDownloadPayload: (...a) => buildGridDownloadPayload(...a),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ attachmentPassword: { value: 'pw' } }),
}))
vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: {
    name: 'ExportButton',
    props: ['downloadFn'],
    render() {
      return h('div', this.$slots.trigger?.())
    },
  },
}))

import MobileAgentsList from '../mobile-agents-list.vue'

describe('MobileAgentsList', () => {
  it('mounts', () => {
    const wrapper = shallowMount(MobileAgentsList)
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has core keys', () => {
    const wrapper = shallowMount(MobileAgentsList)
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('ipAddress')
    expect(keys).toContain('osName')
    expect(keys).toContain('agentVersion')
  })

  it('tableColumns hides excluded columns by default', () => {
    const wrapper = shallowMount(MobileAgentsList)
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('lastUsedTime')
    expect(keys).not.toContain('usageDuration')
  })

  it('tableColumns includes lastRefreshCallTime when allowed', () => {
    const wrapper = shallowMount(MobileAgentsList, {
      props: { hiddenColumns: [] },
    })
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('lastRefreshCallTime')
    expect(keys).toContain('usageDuration')
    expect(keys).toContain('lastUsedTime')
  })

  it('tableColumns includes actions when hasActions true', () => {
    const wrapper = shallowMount(MobileAgentsList, { props: { hasActions: true } })
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('applyCriteria stores criteria and triggers refresh', () => {
    const wrapper = shallowMount(MobileAgentsList)
    const refresh = vi.fn()
    wrapper.vm.$.setupState.applyCriteria({ quals: [{ x: 1 }] }, refresh)
    expect(refresh).toHaveBeenCalled()
  })

  it('getMobileAgents calls api', async () => {
    const wrapper = shallowMount(MobileAgentsList)
    await wrapper.vm.$.setupState.getMobileAgents(10, 0)
    expect(getMobileAgentsApi).toHaveBeenCalled()
  })

  it('getMobileAgents adds exclude criteria when excludeItemsById set', async () => {
    const wrapper = shallowMount(MobileAgentsList, { props: { excludeItemsById: [1] } })
    await wrapper.vm.$.setupState.getMobileAgents(10, 0)
    expect(getMobileAgentsApi).toHaveBeenCalled()
  })

  it('getMobileAgents uses fetchFn prop when provided', async () => {
    const fetchFn = vi.fn(() => Promise.resolve([]))
    const wrapper = shallowMount(MobileAgentsList, { props: { fetchFn } })
    await wrapper.vm.$.setupState.getMobileAgents(10, 0)
    expect(fetchFn).toHaveBeenCalled()
  })

  it('deleteMobileAgents wraps id in array and calls api', async () => {
    const wrapper = shallowMount(MobileAgentsList)
    await wrapper.vm.$.setupState.deleteMobileAgents({ id: 9 })
    expect(deleteDiscoveryAgentsApi).toHaveBeenCalledWith([9], true)
  })

  it('deleteMobileAgents uses deleteFn prop when provided', async () => {
    const deleteFn = vi.fn(() => Promise.resolve())
    const wrapper = shallowMount(MobileAgentsList, { props: { deleteFn } })
    await wrapper.vm.$.setupState.deleteMobileAgents({ id: 9 })
    expect(deleteFn).toHaveBeenCalledWith([9])
  })

  it('bulkDeleteMobileAgents calls api', async () => {
    const wrapper = shallowMount(MobileAgentsList)
    await wrapper.vm.$.setupState.bulkDeleteMobileAgents([1, 2])
    expect(deleteDiscoveryAgentsApi).toHaveBeenCalledWith([1, 2], true)
  })

  it('stickActionFor adds id to sticked array', () => {
    const wrapper = shallowMount(MobileAgentsList)
    wrapper.vm.$.setupState.stickActionFor({ id: 5 })
    expect(wrapper.vm.$.setupState.actionSticked).toContain(5)
  })

  it('stickActionFor uniqs items', () => {
    const wrapper = shallowMount(MobileAgentsList)
    wrapper.vm.$.setupState.stickActionFor({ id: 5 })
    wrapper.vm.$.setupState.stickActionFor({ id: 5 })
    expect(wrapper.vm.$.setupState.actionSticked.filter((i) => i === 5)).toHaveLength(1)
  })

  it('unStickActionFor removes id from sticked', () => {
    const wrapper = shallowMount(MobileAgentsList)
    wrapper.vm.$.setupState.actionSticked = [3, 4]
    wrapper.vm.$.setupState.unStickActionFor({ id: 3 })
    expect(wrapper.vm.$.setupState.actionSticked).toEqual([4])
  })
})

describe('MobileAgentsList slots and download', () => {
  const refreshList = vi.fn()
  const toggleSelectAll = vi.fn()
  const remove = vi.fn()
  const item = {
    id: 7,
    name: 'ag',
    active: true,
    lastRefreshCallTime: 11,
    usageDuration: 22,
    lastUsedTime: 33,
  }
  const mountIt = (props = {}, slotItem = item) =>
    mount(MobileAgentsList, {
      props,
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            emits: ['selection-change'],
            render() {
              const s = this.$slots
              return h('div', [
                s['add-controls']?.({ refreshList, sortedColumn: { key: 'name' } }),
                s['bulk-actions']?.({ selectedIds: [1] }),
                s.name?.({ item: slotItem }),
                s.lastRefreshCallTime?.({ item: slotItem }),
                s.usageDuration?.({ item: slotItem }),
                s.lastUsedTime?.({ item: slotItem }),
                s.actions?.({ item: slotItem, remove, toggleSelectAll }),
              ])
            },
          },
          FlotoSearchBar: { name: 'FlotoSearchBar', emits: ['change'], template: '<div />' },
          MTooltip: {
            render() {
              return h('div', [this.$slots.trigger?.(), this.$slots.default?.()])
            },
          },
          FlotoDeleteBtn: { name: 'FlotoDeleteBtn', emits: ['confirm'], template: '<i />' },
        },
      },
    })

  it('renders cell formatting from filters', () => {
    const wrapper = mountIt()
    const text = wrapper.text()
    expect(text).toContain('ag')
    expect(text).toContain('dt(11)')
    expect(text).toContain('dur(22)')
    expect(text).toContain('dt(33) (ago(33))')
  })

  it('renders --- when lastUsedTime is empty', () => {
    const wrapper = mountIt({}, { ...item, lastUsedTime: null })
    expect(wrapper.text()).toContain('---')
  })

  it('forwards selection-change', () => {
    const wrapper = mountIt()
    wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('selection-change', [3])
    expect(wrapper.emitted('selection-change')[0]).toEqual([[3]])
  })

  it('search bar change applies criteria and refreshes; only when searchable', () => {
    expect(mountIt().findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(false)
    const wrapper = mountIt({ searchable: true })
    wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { quals: [{ a: 1 }] })
    expect(refreshList).toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.searchCriterias).toEqual({ quals: [{ a: 1 }] })
  })

  it('bulk actions render only when allowBulkAction and receive delete fn', async () => {
    expect(mountIt().findComponent({ name: 'BulkActions' }).exists()).toBe(false)
    const wrapper = mountIt({ allowBulkAction: true })
    const bulk = wrapper.findComponent({ name: 'BulkActions' })
    expect(bulk.exists()).toBe(true)
    await bulk.vm.$attrs['bulk-delete-fn']([5])
    expect(deleteDiscoveryAgentsApi).toHaveBeenCalledWith([5], true)
  })

  it('export download builds payload and calls downloadApi', async () => {
    const wrapper = mountIt()
    wrapper.vm.$.setupState.searchCriterias = { quals: [{ q: 1 }] }
    const res = await wrapper
      .findComponent({ name: 'ExportButton' })
      .vm.$.props.downloadFn({ exportFormat: 'csv' })
    expect(buildGridDownloadPayload).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'agent',
        data: { exportFormat: 'csv' },
        quals: [{ q: 1 }],
        preferencePassword: 'pw',
        columns: ['name', 'ipAddress', 'osName', 'agentVersion', 'lastRefreshCallTime'],
      })
    )
    expect(downloadApi).toHaveBeenCalledWith('agent', expect.any(Object), { key: 'name' })
    expect(res).toBe('ok')
  })

  it('action cell click toggles select, sticky/hover classes and delete confirm', async () => {
    const wrapper = mountIt({ hoverableActions: true })
    const td = wrapper.findAll('td').at(-1)
    expect(td.classes()).toContain('hover-action-container')
    wrapper.vm.$.setupState.stickActionFor({ id: 7 })
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('td').at(-1).classes()).toContain('sticky-action')
    await td.trigger('click')
    expect(toggleSelectAll).toHaveBeenCalled()
    wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(remove).toHaveBeenCalled()
    expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$attrs.message).toBe(
      'confirm_delete_item'
    )
  })
})

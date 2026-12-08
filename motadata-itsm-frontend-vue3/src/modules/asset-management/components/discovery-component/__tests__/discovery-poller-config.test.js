import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: { POLLER: 'poller' },
}))

vi.mock('@/utils/id', () => ({ generateId: () => 'gen-id' }))

vi.mock('@/data/search', () => ({
  transformSearchCriteriaForServer: (m, c) => ({ ...c, _m: m }),
}))

vi.mock('@/filters/datetime.js', () => ({ default: (x) => `dt:${x}` }))

vi.mock('../bulk-update-error-drawer.vue', () => ({
  default: { name: 'BulkUpdateErrorDrawer', template: '<div />' },
}))

vi.mock('@/components/search/sources', () => ({
  discoveryPollerConfigExcludeSearchParams: ['p1'],
}))

const getDiscoverPollerConfigApi = vi.fn(() => Promise.resolve([]))
const deleteDiscoveryPollerConfigApi = vi.fn(() => Promise.resolve())
vi.mock('../../../api/discovery-agents-api', () => ({
  getDiscoverPollerConfigApi: (...a) => getDiscoverPollerConfigApi(...a),
  deleteDiscoveryPollerConfigApi: (...a) => deleteDiscoveryPollerConfigApi(...a),
}))

vi.mock('../bulk-actions.vue', () => ({ default: { name: 'BulkActions', template: '<div />' } }))
vi.mock('../discovery-poller-config-settings-drawer.vue', () => ({
  default: { name: 'DiscoveryPollerConfigSettingsDrawer', template: '<div />' },
}))
vi.mock('../poller-build.vue', () => ({
  default: { name: 'PollerBuild', template: '<div />' },
}))

vi.mock('../discovery-agent/agent-log-task-drawer.vue', () => ({
  default: {
    name: 'AgentLogTaskDrawer',
    props: { resource: { type: Object, required: true }, type: { type: String, default: 'agent' } },
    template: '<a class="stub-AgentLogTaskDrawer" />',
  },
}))

vi.mock('../discovery-agent/agent-log-request-drawer.vue', () => ({
  default: {
    name: 'AgentLogRequestDrawer',
    props: { resource: { type: Object, required: true }, type: { type: String, default: 'agent' } },
    template: '<div class="stub-AgentLogRequestDrawer" />',
  },
}))

import DiscoveryPollerConfig from '../discovery-poller-config.vue'

describe('DiscoveryPollerConfig', () => {
  it('mounts', () => {
    const w = shallowMount(DiscoveryPollerConfig)
    expect(w.exists()).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const w = shallowMount(DiscoveryPollerConfig)
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('actions')
  })

  it('excludedSearchParams includes exclude params', () => {
    const w = shallowMount(DiscoveryPollerConfig)
    expect(w.vm.$.setupState.excludedSearchParams).toContain('p1')
  })

  it('applyCriteria updates and calls refreshList', () => {
    const w = shallowMount(DiscoveryPollerConfig)
    const refresh = vi.fn()
    w.vm.$.setupState.applyCriteria({ quals: [{ a: 1 }] }, refresh)
    expect(w.vm.$.setupState.searchCriterias).toEqual({ quals: [{ a: 1 }] })
    expect(refresh).toHaveBeenCalled()
  })

  it('handleBulkUpdateErrors stores errors', () => {
    const w = shallowMount(DiscoveryPollerConfig)
    w.vm.$.setupState.handleBulkUpdateErrors([{ id: 1 }])
    expect(w.vm.$.setupState.bulkUpdateErrors).toEqual([{ id: 1 }])
  })

  it('getDiscoverPollerConfig with excludeItemsById appends qual', async () => {
    getDiscoverPollerConfigApi.mockClear()
    const w = shallowMount(DiscoveryPollerConfig, { props: { excludeItemsById: [5, 6] } })
    await w.vm.$.setupState.getDiscoverPollerConfig(10, 0)
    const call = getDiscoverPollerConfigApi.mock.calls[0]
    expect(call[1].quals.length).toBeGreaterThan(0)
  })

  it('getDiscoverPollerConfig uses fetchFn when provided', async () => {
    const fetchFn = vi.fn(() => Promise.resolve([]))
    const w = shallowMount(DiscoveryPollerConfig, { props: { fetchFn } })
    await w.vm.$.setupState.getDiscoverPollerConfig(10, 0)
    expect(fetchFn).toHaveBeenCalled()
  })

  it('deleteDiscoveryPollerConfig calls api with array', async () => {
    deleteDiscoveryPollerConfigApi.mockClear()
    const w = shallowMount(DiscoveryPollerConfig)
    await w.vm.$.setupState.deleteDiscoveryPollerConfig({ id: 99 })
    expect(deleteDiscoveryPollerConfigApi).toHaveBeenCalledWith([99])
  })

  it('deleteDiscoveryPollerConfig uses deleteFn when provided', async () => {
    const deleteFn = vi.fn(() => Promise.resolve())
    const w = shallowMount(DiscoveryPollerConfig, { props: { deleteFn } })
    await w.vm.$.setupState.deleteDiscoveryPollerConfig({ id: 9 })
    expect(deleteFn).toHaveBeenCalledWith([9])
  })

  it('stickActionFor adds to sticked list', () => {
    const w = shallowMount(DiscoveryPollerConfig)
    w.vm.$.setupState.stickActionFor({ id: 1 })
    expect(w.vm.$.setupState.actionSticked).toContain(1)
  })

  it('unStickActionFor removes from sticked list', () => {
    const w = shallowMount(DiscoveryPollerConfig)
    w.vm.$.setupState.actionSticked = [1, 2, 3]
    w.vm.$.setupState.unStickActionFor({ id: 2 })
    expect(w.vm.$.setupState.actionSticked).toEqual([1, 3])
  })
})

// Bug 47387: the row action must be the drawer TRIGGER (AgentLogTaskDrawer), not the
// drawer BODY (AgentLogRequestDrawer) — the body is a full crud table and renders a
// nested table inside every poller row.
describe('DiscoveryPollerConfig row actions', () => {
  const CrudContainerStub = {
    name: 'FlotoCrudContainer',
    data() {
      return { row: { id: 11, name: 'Poller-11' } }
    },
    template: '<div><slot name="actions" :item="row" :remove="() => {}" /></div>',
  }

  const mountRow = () =>
    shallowMount(DiscoveryPollerConfig, {
      global: { stubs: { FlotoCrudContainer: CrudContainerStub } },
    })

  it('renders the log drawer trigger in the actions cell', () => {
    const w = mountRow()
    expect(w.findComponent({ name: 'AgentLogTaskDrawer' }).exists()).toBe(true)
  })

  it('does not render the log request body inline in the row', () => {
    const w = mountRow()
    expect(w.findComponent({ name: 'AgentLogRequestDrawer' }).exists()).toBe(false)
  })

  it('passes the row and the poller type to the log drawer', () => {
    const drawer = mountRow().findComponent({ name: 'AgentLogTaskDrawer' })
    expect(drawer.props('type')).toBe('poller')
    expect(drawer.props('resource')).toMatchObject({ id: 11, name: 'Poller-11' })
  })
})

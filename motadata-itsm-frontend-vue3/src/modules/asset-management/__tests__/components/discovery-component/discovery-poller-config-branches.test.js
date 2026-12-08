import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = await vi.hoisted(async () => {
  const { vi } = await import('vitest')
  return {
    item: {},
    getApi: vi.fn(),
    deleteApi: vi.fn(),
    downloadApi: vi.fn(),
    buildPayload: vi.fn(),
    refreshList: vi.fn(),
    remove: vi.fn(),
    sorted: 'name',
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}(${Object.values(p).join(',')})` : k),
    tc: (k, n) => (n ? `${k}#${n}` : k),
  }),
}))
vi.mock('@/constants', () => ({ default: { POLLER: 'poller' } }))
vi.mock('@/data/search', () => ({
  transformSearchCriteriaForServer: (m, c) => ({ transformed: c, m }),
}))
vi.mock('@/filters/datetime.js', () => ({ default: (x) => `dt:${x}` }))
vi.mock('@/components/search/sources', () => ({
  discoveryPollerConfigExcludeSearchParams: ['p1', 'p2'],
}))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getDiscoverPollerConfigApi: h.getApi,
  deleteDiscoveryPollerConfigApi: h.deleteApi,
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ attachmentPassword: { value: 'pw' } }),
}))
vi.mock('@/modules/reports/reports-api', () => ({ downloadApi: h.downloadApi }))
vi.mock('@/modules/asset-management/helpers/grid-download', () => ({
  buildGridDownloadPayload: h.buildPayload,
}))
vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: { name: 'ExportButton', props: ['downloadFn'], template: '<i />' },
}))

import DiscoveryPollerConfig from '../../../components/discovery-component/discovery-poller-config.vue'

const stub = (name, props = []) => ({ name, props, template: '<div><slot /></div>' })
const stubs = {
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: ['selectable', 'fetchFn', 'deleteFn', 'columns'],
    emits: ['selection-change'],
    setup: () => ({ h }),
    template: `<div>
      <slot name="add-controls" :refreshList="h.refreshList" :sortedColumn="h.sorted" />
      <slot name="before-list" />
      <slot name="bulk-actions" :marker="1" />
      <slot name="name" :item="h.item" />
      <slot name="hostName" :item="h.item" />
      <slot name="credentialProfileName" :item="h.item" />
      <slot name="ipAddress" :item="h.item" />
      <slot name="nmapStatus" :item="h.item" />
      <slot name="osName" :item="h.item" />
      <slot name="pollerVersion" :item="h.item" />
      <slot name="lastRefreshCallTime" :item="h.item" />
      <slot name="actions" :item="h.item" :remove="h.remove" />
      <slot :rowData="1" />
    </div>`,
  },
  MRow: stub('MRow'),
  MCol: stub('MCol'),
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MButton: {
    name: 'MButton',
    emits: ['click'],
    template: '<button @click="$emit(\'click\')"><slot /></button>',
  },
  MIcon: { name: 'MIcon', emits: ['click'], template: '<i @click="$emit(\'click\')" />' },
  MAlert: { template: '<div><slot /><slot name="close-btn" /></div>' },
  FlotoSearchBar: {
    name: 'FlotoSearchBar',
    props: ['moduleName', 'excludeSearchParams'],
    emits: ['change'],
    template: '<i />',
  },
  PollerBuild: stub('PollerBuild'),
  DiscoveryPollerConfigSettingsDrawer: stub('DiscoveryPollerConfigSettingsDrawer'),
  BulkUpdateErrorDrawer: stub('BulkUpdateErrorDrawer', ['moduleName', 'errors']),
  BulkActions: {
    name: 'BulkActions',
    props: ['marker', 'bulkDeleteFn', 'type'],
    emits: ['bulk-update-error'],
    template: '<i />',
  },
  FlotoDot: { name: 'FlotoDot', props: ['bg'], template: '<i />' },
  AgentLogTaskDrawer: {
    name: 'AgentLogTaskDrawer',
    props: ['resource', 'type'],
    template: '<i />',
  },
  FlotoDeleteBtn: {
    name: 'FlotoDeleteBtn',
    props: ['message'],
    emits: ['confirm'],
    template: '<i />',
  },
}

const mountList = (props = {}, item = {}, slots = {}) => {
  h.item = { id: 1, ...item }
  return shallowMount(DiscoveryPollerConfig, { props, slots, global: { stubs } })
}
const crud = (w) => w.findComponent({ name: 'FlotoCrudContainer' })

describe('discovery-poller-config', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    h.getApi.mockResolvedValue({ items: [], total: 0 })
    h.deleteApi.mockResolvedValue()
    h.sorted = 'name'
  })

  it('declares sortable columns for id, version and last sync only', () => {
    const cols = crud(mountList()).props('columns')
    expect(cols.map((c) => c.key)).toEqual([
      'name',
      'hostName',
      'ipAddress',
      'osName',
      'pollerVersion',
      'nmapStatus',
      'lastRefreshCallTime',
      'credentialProfileName',
      'actions',
    ])
    expect(cols.filter((c) => c.sortable).map((c) => c.key)).toEqual([
      'name',
      'pollerVersion',
      'lastRefreshCallTime',
    ])
  })

  it.each([true, false])(
    'selectable=%s reaches the container and selection is re-emitted',
    (selectable) => {
      const w = mountList({ selectable })
      expect(crud(w).props('selectable')).toBe(selectable)
      crud(w).vm.$emit('selection-change', [1])
      expect(w.emitted('selection-change')[0][0]).toEqual([1])
    }
  )

  describe('search', () => {
    it('is absent unless searchable', () => {
      expect(mountList().findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(false)
    })

    it('searchable bar excludes unsupported params and refreshes on change', async () => {
      const w = mountList({ searchable: true })
      const bar = w.findComponent({ name: 'FlotoSearchBar' })
      expect(bar.props('moduleName')).toBe('poller')
      expect(bar.props('excludeSearchParams')).toEqual(['p1', 'p2'])
      bar.vm.$emit('change', { quals: [{ q: 1 }] })
      expect(h.refreshList).toHaveBeenCalledTimes(1)
      await crud(w).props('fetchFn')(10, 0, 'name')
      expect(h.getApi).toHaveBeenCalledWith({}, { quals: [{ q: 1 }] }, 10, 0, 'name')
    })

    it('refresh button refreshes', async () => {
      await mountList().find('#refresh-btn, button').trigger('click')
      expect(h.refreshList).toHaveBeenCalled()
    })
  })

  describe('fetching', () => {
    it('queries the api with empty filters and no qualifications by default', async () => {
      const resp = { items: [{ id: 1 }], total: 1 }
      h.getApi.mockResolvedValue(resp)
      await expect(crud(mountList()).props('fetchFn')(25, 50, 'pollerVersion')).resolves.toBe(resp)
      expect(h.getApi).toHaveBeenCalledWith({}, { quals: [] }, 25, 50, 'pollerVersion')
    })

    it('excluded ids become a not-in qualification, without piling up across fetches', async () => {
      const w = mountList({ excludeItemsById: [3, 4] })
      const fetchFn = crud(w).props('fetchFn')
      await fetchFn(10, 0)
      await fetchFn(10, 0)
      const q = {
        transformed: {
          operator: { value: 'not_in' },
          paramName: 'id',
          value: [3, 4],
          valueType: 'long',
        },
        m: 'poller',
      }
      expect(h.getApi.mock.calls[0][1]).toEqual({ quals: [q] })
      expect(h.getApi.mock.calls[1][1]).toEqual({ quals: [q] })
    })

    it('a custom fetchFn replaces the default api', async () => {
      const fetchFn = vi.fn().mockResolvedValue('custom')
      const w = mountList({ fetchFn, excludeItemsById: [9] })
      await expect(crud(w).props('fetchFn')(5, 1, 'name')).resolves.toBe('custom')
      expect(fetchFn).toHaveBeenCalledWith({}, { quals: [expect.any(Object)] }, 5, 1, 'name')
      expect(h.getApi).not.toHaveBeenCalled()
    })
  })

  describe('deleting', () => {
    it('deletes the id through the api as a list', async () => {
      await crud(mountList()).props('deleteFn')({ id: 8, name: 'x' })
      expect(h.deleteApi).toHaveBeenCalledWith([8])
    })

    it('a custom deleteFn takes over', async () => {
      const deleteFn = vi.fn().mockResolvedValue()
      await crud(mountList({ deleteFn })).props('deleteFn')({ id: 8 })
      expect(deleteFn).toHaveBeenCalledWith([8])
      expect(h.deleteApi).not.toHaveBeenCalled()
    })

    it('row delete button confirms into the container remove', () => {
      const w = mountList()
      const btn = w.findComponent({ name: 'FlotoDeleteBtn' })
      expect(btn.props('message')).toBe('confirm_delete_item(poller)')
      btn.vm.$emit('confirm')
      expect(h.remove).toHaveBeenCalledTimes(1)
    })
  })

  describe('download', () => {
    it('builds the export payload from search criteria and sends it with the sort', async () => {
      h.buildPayload.mockReturnValue({ payload: 1 })
      h.sorted = 'pollerVersion'
      const w = mountList({ searchable: true })
      w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { quals: [{ q: 1 }] })
      await flushPromises()
      await w.findComponent({ name: 'ExportButton' }).props('downloadFn')({ exportFormat: 'csv' })
      const args = h.buildPayload.mock.calls[0][0]
      expect(args).toMatchObject({
        model: 'poller',
        data: { exportFormat: 'csv' },
        quals: [{ q: 1 }],
        exportDisplayName: 'DiscoveryPollers',
        preferencePassword: 'pw',
        propKeyPrefix: 'poller.',
      })
      expect(args.columns).toEqual([
        'name',
        'hostName',
        'ipAddress',
        'osName',
        'pollerVersion',
        'nmapStatus',
        'lastRefreshCallTime',
        'credentialProfileName',
      ])
      expect(h.downloadApi).toHaveBeenCalledWith('poller', { payload: 1 }, 'pollerVersion')
    })

    it('tolerates a criteria object without qualifications', async () => {
      const w = mountList({ searchable: true })
      w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', undefined)
      await flushPromises()
      await w.findComponent({ name: 'ExportButton' }).props('downloadFn')({})
      expect(h.buildPayload.mock.calls[0][0].quals).toEqual([])
    })
  })

  describe('bulk actions and errors', () => {
    it('are offered only when allowed', () => {
      expect(mountList().findComponent({ name: 'BulkActions' }).exists()).toBe(false)
      const bulkDeleteFn = vi.fn()
      const b = mountList({ allowBulkAction: true, bulkDeleteFn }).findComponent({
        name: 'BulkActions',
      })
      expect(b.props('bulkDeleteFn')).toBe(bulkDeleteFn)
      expect(b.props('type')).toBe('poller')
      expect(b.props('marker')).toBe(1)
    })

    it('failures show a count, a details drawer and can be dismissed', async () => {
      const w = mountList({ allowBulkAction: true })
      expect(w.text()).not.toContain('bulk_update_error')
      const errors = [{ id: 1 }, { id: 2 }, { id: 3 }]
      w.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', errors)
      await flushPromises()
      expect(w.text()).toContain('bulk_update_error(poller#3)')
      expect(w.findComponent({ name: 'BulkUpdateErrorDrawer' }).props()).toMatchObject({
        moduleName: 'poller',
        errors,
      })
      w.findAllComponents({ name: 'MIcon' }).at(-1).vm.$emit('click')
      await flushPromises()
      expect(w.text()).not.toContain('bulk_update_error')
    })

    it('an empty failure list shows nothing', async () => {
      const w = mountList({ allowBulkAction: true })
      w.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', [])
      await flushPromises()
      expect(w.text()).not.toContain('bulk_update_error')
    })
  })

  describe('cells', () => {
    it.each([
      [true, '#6bda7b'],
      [false, '#ffe000'],
    ])('active=%s dot colour %s and shows the id', (active, bg) => {
      const w = mountList({}, { active, name: 'POL-1' })
      expect(w.findComponent({ name: 'FlotoDot' }).props('bg')).toBe(bg)
      expect(w.find('td.resource-link').text()).toBe('POL-1')
    })

    it('shows --- for each missing text field', () => {
      const w = mountList({}, {})
      const tds = w.findAll('td.text-ellipsis').map((t) => t.text())
      expect(tds.filter((t) => t === '---')).toHaveLength(5)
    })

    it('shows actual values when present', () => {
      const w = mountList(
        {},
        {
          hostName: 'host',
          credentialProfileName: 'cred',
          ipAddress: '1.2.3.4',
          osName: 'Linux',
          pollerVersion: '9.1',
          lastRefreshCallTime: 77,
        }
      )
      const text = w.text()
      ;['host', 'cred', '1.2.3.4', 'Linux', '9.1', 'dt:77'].forEach((v) =>
        expect(text).toContain(v)
      )
    })

    it.each([
      [{ nmapEnabled: true, nmapVersion: '7.9' }, 'enabled (7.9)'],
      [{ nmapEnabled: true }, 'enabled'],
      [{ nmapEnabled: false, nmapVersion: '7.9' }, 'disabled (7.9)'],
      [{}, 'disabled'],
    ])('nmap status for %j', (item, expected) => {
      const w = mountList({}, item)
      const cells = w.findAll('td.text-ellipsis').map((t) => t.text().replace(/\s+/g, ' ').trim())
      expect(cells).toContain(expected)
    })
  })

  describe('row actions', () => {
    it('log drawer targets the poller row', () => {
      const d = mountList({}, { id: 5 }).findComponent({ name: 'AgentLogTaskDrawer' })
      expect(d.props('resource')).toMatchObject({ id: 5 })
      expect(d.props('type')).toBe('poller')
    })

    it('action slot can replace the default buttons and drive the sticky state', async () => {
      const w = mountList(
        {},
        { id: 5 },
        {
          action: `<template #action="p"><button id="stick" @click="p.stickAction()">s</button><button id="unstick" @click="p.unstickAction()">u</button></template>`,
        }
      )
      expect(w.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
      const cell = () => w.findAll('td').find((t) => t.find('#stick').exists())
      expect(cell().classes()).not.toContain('sticky-action')
      await w.find('#stick').trigger('click')
      expect(cell().classes()).toContain('sticky-action')
      await w.find('#stick').trigger('click')
      await w.find('#unstick').trigger('click')
      expect(cell().classes()).not.toContain('sticky-action')
    })

    it('forwards the container default slot', () => {
      const w = mountList(
        {},
        {},
        { default: '<template #default="d"><p id="dflt">{{ d.rowData }}</p></template>' }
      )
      expect(w.find('#dflt').text()).toBe('1')
    })
  })
})

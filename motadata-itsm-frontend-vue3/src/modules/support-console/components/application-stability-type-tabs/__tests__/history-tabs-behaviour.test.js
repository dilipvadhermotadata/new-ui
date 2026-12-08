import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises } from '@vue/test-utils'

const { api } = vi.hoisted(() => ({ api: { fn: null } }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((v) => `dt:${v}`) }))
vi.mock('@/filters/timeago', () => ({ default: vi.fn((v) => `ago:${v}`) }))
vi.mock('../../../api/application-stability-monitoring', () => ({
  getApplicationStabilityMonitoringApi: (...a) => api.fn(...a),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { slotStub } from '@tests/helpers/slot-stub'
import { fetchingCrudStub } from '@tests/helpers/fetching-crud'
import DcDrTab from '../dc_dr-tab.vue'
import NsqTab from '../nsq-tab.vue'
import NginxTab from '../nginx-tab.vue'
import ElasticTab from '../elastic-tab.vue'
import PostgresqlTab from '../postgresql-tab.vue'

const drawer = (name) =>
  defineComponent({
    name,
    props: ['resource'],
    emits: ['hide'],
    setup: (p) => () => h('div', { class: 'drawer' }, p.resource ? p.resource.id : 'closed'),
  })

const wrappers = []
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})

function mountTab(component, type, extraStubs = {}) {
  const crud = fetchingCrudStub()
  const w = mountWithPlugins(component, {
    props: { type },
    global: {
      stubs: { FlotoCrudContainer: crud.stub, MTooltip: slotStub('MTooltip'), ...extraStubs },
    },
  })
  wrappers.push(w)
  return { w, crud }
}
const cell = (w, row, col) => w.find(`[data-row="${row}"] [data-col="${col}"]`).text()

const tabs = [
  ['DCDRTab', DcDrTab, 'dc_dr', { DatabaseHealthDrawer: drawer('DatabaseHealthDrawer') }],
  ['NsqTab', NsqTab, 'nsq', { NsqTopicsDrawer: drawer('NsqTopicsDrawer') }],
  ['NginxTab', NginxTab, 'nginx', { NginxTopicsDrawer: drawer('NginxTopicsDrawer') }],
  ['ElasticTab', ElasticTab, 'elastic', { ElasticServicesDrawer: drawer('ElasticServicesDrawer') }],
  ['PostgresqlTab', PostgresqlTab, 'postgresql', {}],
]

describe.each(tabs)('%s history toggle', (_, component, type, stubs) => {
  beforeEach(() => {
    const row = type === 'dc_dr' ? { id: 1, master: {}, slave: {} } : { id: 1 }
    api.fn = vi.fn().mockResolvedValue({ items: [row], total: 1 })
  })

  it('loads only the latest record by default', async () => {
    const { w } = mountTab(component, type, stubs)
    await flushPromises()
    expect(api.fn).toHaveBeenCalledWith(type, 1, 0)
    expect(w.find('.crud').attributes('data-per-page')).toBe('1')
  })

  it('switching history on remounts the list after 500ms and loads the full page size', async () => {
    vi.useFakeTimers()
    const { w } = mountTab(component, type, stubs)
    await flushPromises()
    api.fn.mockClear()
    w.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    await w.vm.$nextTick()
    vi.advanceTimersByTime(499)
    await w.vm.$nextTick()
    expect(api.fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    await flushPromises()
    expect(api.fn).toHaveBeenCalledWith(type, 10, 0)
    expect(w.find('.crud').attributes('data-per-page')).toBe('undefined')
  })

  it('the refresh button refreshes the list', async () => {
    const { w, crud } = mountTab(component, type, stubs)
    await flushPromises()
    await w.find('[data-slot="trigger"] .stub-MButton').trigger('click')
    expect(crud.refresh).toHaveBeenCalledTimes(1)
  })
})

describe('DCDRTab rows', () => {
  const item = {
    id: 'a1',
    dbClustering: true,
    connectivity: false,
    replicationStatus: 'active',
    alertTriggered: false,
    createdAt: 1700,
    master: {
      clientIp: '10.0.0.1',
      writeLag: '2ms',
      state: 'streaming',
      syncState: 'sync',
      fileSyncCronEnabled: true,
    },
    slave: { clientIp: '10.0.0.2', writeLag: '', state: '', syncState: 'async' },
  }
  const mountRows = async (row) => {
    api.fn = vi.fn().mockResolvedValue({ items: [row], total: 1 })
    const r = mountTab(DcDrTab, 'dc_dr', { DatabaseHealthDrawer: drawer('DatabaseHealthDrawer') })
    await flushPromises()
    return r.w
  }

  it('shows master and slave values with placeholders for blanks', async () => {
    const w = await mountRows(item)
    expect(cell(w, 0, 'clientIp')).toContain('10.0.0.1')
    expect(cell(w, 0, 'clientIp')).toContain('10.0.0.2')
    expect(cell(w, 0, 'writeLag')).toMatch(/2ms\s+---/)
    expect(cell(w, 0, 'state')).toMatch(/streaming\s+---/)
    expect(cell(w, 0, 'syncState')).toMatch(/sync\s+async/)
  })

  it('shows created time with its relative age', async () => {
    const w = await mountRows(item)
    expect(cell(w, 0, 'createdAt')).toContain('dt:1700')
    expect(cell(w, 0, 'createdAt')).toContain('(ago:1700)')
  })

  it('renders enabled/active/success states with the success dot', async () => {
    const w = await mountRows(item)
    const text = cell(w, 0, 'status')
    expect(text).toMatch(/enabled/)
    expect(text).toMatch(/disabled/)
    expect(text).toMatch(/success/)
    expect(text).not.toMatch(/\berror\b(?!:)/)
    expect(text).not.toMatch(/in_active/)
  })

  it('renders disabled/in_active/error states for an unhealthy cluster', async () => {
    const w = await mountRows({
      ...item,
      dbClustering: false,
      connectivity: true,
      replicationStatus: 'stopped',
      alertTriggered: true,
      master: { ...item.master, fileSyncCronEnabled: false },
    })
    const dots = w.findAll('[data-col="status"] .stub-FlotoDot')
    expect(dots).toHaveLength(5)
    const text = cell(w, 0, 'status')
    expect(text).toMatch(/in_active/)
    expect(text.match(/in_active/g)).toHaveLength(2)
    expect(text).toMatch(/error\s/)
  })

  it('tolerates a master without file sync info', async () => {
    const w = await mountRows({ ...item, master: { clientIp: 'x' } })
    expect(cell(w, 0, 'status')).toContain('in_active')
  })

  it('opens the database health drawer for the clicked row and closes it on hide', async () => {
    const w = await mountRows(item)
    await w.find('[data-col="action"] .stub-MButton').trigger('click')
    expect(w.find('.drawer').text()).toBe('a1')
    w.findComponent({ name: 'DatabaseHealthDrawer' }).vm.$emit('hide')
    await w.vm.$nextTick()
    expect(w.find('.drawer').text()).toBe('closed')
  })
})

describe('NsqTab rows', () => {
  it('renders topic values and opens the topics drawer', async () => {
    api.fn = vi.fn().mockResolvedValue({
      items: [
        {
          id: 'n1',
          hostname: 'h1',
          broadcastAddress: '1.1.1.1',
          httpPort: 4151,
          tcpPort: 4150,
          startTime: 99,
          status: 'ok',
          version: '1.2',
        },
        { id: 'n2' },
      ],
      total: 2,
    })
    const { w } = mountTab(NsqTab, 'nsq', { NsqTopicsDrawer: drawer('NsqTopicsDrawer') })
    await flushPromises()
    expect(cell(w, 0, 'hostname')).toBe('h1')
    expect(cell(w, 0, 'broadcastAddress')).toBe('1.1.1.1')
    expect(cell(w, 0, 'httpPort')).toBe('4151')
    expect(cell(w, 0, 'tcpPort')).toBe('4150')
    expect(cell(w, 0, 'startTime')).toBe('dt:99')
    expect(cell(w, 0, 'status')).toBe('ok')
    expect(cell(w, 0, 'version')).toBe('1.2')
    expect(cell(w, 1, 'hostname')).toBe('---')
    expect(cell(w, 1, 'broadcastAddress')).toBe('---')
    expect(cell(w, 1, 'status')).toBe('---')
    expect(cell(w, 1, 'version')).toBe('---')
    await w.find('[data-row="1"] [data-col="action"] .stub-MButton').trigger('click')
    expect(w.find('.drawer').text()).toBe('n2')
    w.findComponent({ name: 'NsqTopicsDrawer' }).vm.$emit('hide')
    await w.vm.$nextTick()
    expect(w.find('.drawer').text()).toBe('closed')
  })
})

describe('NginxTab rows', () => {
  it('renders connection counters and opens the properties drawer', async () => {
    api.fn = vi.fn().mockResolvedValue({
      items: [
        { id: 'g1', activeConnections: 12, reading: 1, waiting: 3, writing: 2 },
        { id: 'g2' },
      ],
      total: 2,
    })
    const { w } = mountTab(NginxTab, 'nginx', { NginxTopicsDrawer: drawer('NginxTopicsDrawer') })
    await flushPromises()
    expect(cell(w, 0, 'activeConnections')).toBe('12')
    expect(cell(w, 0, 'reading')).toBe('1')
    expect(cell(w, 0, 'waiting')).toBe('3')
    expect(cell(w, 0, 'writing')).toBe('2')
    expect(cell(w, 1, 'activeConnections')).toBe('---')
    expect(cell(w, 1, 'writing')).toBe('---')
    await w.find('[data-row="0"] [data-col="action"] .stub-MButton').trigger('click')
    expect(w.find('.drawer').text()).toBe('g1')
    w.findComponent({ name: 'NginxTopicsDrawer' }).vm.$emit('hide')
    await w.vm.$nextTick()
    expect(w.find('.drawer').text()).toBe('closed')
  })
})

describe('ElasticTab rows', () => {
  it('formats cluster health values and opens the services drawer', async () => {
    api.fn = vi.fn().mockResolvedValue({
      items: [
        {
          id: 'e1',
          status: 'green',
          clusterName: 'c1',
          taskMaxWaitingInQueueMillis: 40,
          timedOut: true,
          activeShardsPercentAsNumber: 100,
        },
        { id: 'e2' },
      ],
      total: 2,
    })
    const { w } = mountTab(ElasticTab, 'elastic', {
      ElasticServicesDrawer: drawer('ElasticServicesDrawer'),
    })
    await flushPromises()
    expect(cell(w, 0, 'status')).toBe('green')
    expect(cell(w, 0, 'clusterName')).toBe('c1')
    expect(cell(w, 0, 'taskMaxWaitingInQueueMillis')).toBe('40 ms')
    expect(cell(w, 0, 'timedOut')).toBe('Yes')
    expect(cell(w, 0, 'activeShardsPercentAsNumber')).toBe('100%')
    expect(cell(w, 1, 'status')).toBe('---')
    expect(cell(w, 1, 'clusterName')).toBe('---')
    expect(cell(w, 1, 'taskMaxWaitingInQueueMillis')).toBe('0 ms')
    expect(cell(w, 1, 'timedOut')).toBe('No')
    expect(cell(w, 1, 'activeShardsPercentAsNumber')).toBe('0%')
    await w.find('[data-row="1"] [data-col="action"] .stub-MButton').trigger('click')
    expect(w.find('.drawer').text()).toBe('e2')
    w.findComponent({ name: 'ElasticServicesDrawer' }).vm.$emit('hide')
    await w.vm.$nextTick()
    expect(w.find('.drawer').text()).toBe('closed')
  })
})

describe('PostgresqlTab rows', () => {
  it('shows process counts defaulting to 0', async () => {
    api.fn = vi.fn().mockResolvedValue({
      items: [
        {
          id: 'p1',
          archiver: 2,
          walwriter: 3,
          checkpointer: 1,
          clientBackend: 8,
          backgroundWriter: 1,
          autovacuumLauncher: 1,
          logicalReplicationLauncher: 1,
        },
        { id: 'p2' },
      ],
      total: 2,
    })
    const { w } = mountTab(PostgresqlTab, 'postgresql')
    await flushPromises()
    expect(cell(w, 0, 'archiver')).toBe('2')
    expect(cell(w, 0, 'clientBackend')).toBe('8')
    for (const col of [
      'archiver',
      'walwriter',
      'checkpointer',
      'clientBackend',
      'backgroundWriter',
      'autovacuumLauncher',
      'logicalReplicationLauncher',
    ]) {
      expect(cell(w, 1, col)).toBe('0')
    }
  })
})

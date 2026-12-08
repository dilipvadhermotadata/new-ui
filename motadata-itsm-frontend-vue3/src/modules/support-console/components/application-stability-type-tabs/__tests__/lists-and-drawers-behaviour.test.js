import { describe, it, expect, vi, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { slotStub } from '@tests/helpers/slot-stub'
import { fetchingCrudStub } from '@tests/helpers/fetching-crud'
import ElasticServicesList from '../elastic-services-list.vue'
import NginxPropertiesList from '../nginx-properties-list.vue'
import NsqTopicsList from '../nsq-topics-list.vue'
import ServiceopsServicesList from '../serviceops-services-list.vue'
import ElasticServicesDrawer from '../elastic-services-drawer.vue'
import NginxPropertiesDrawer from '../nginx-properties-drawer.vue'
import NsqTopicsDrawer from '../nsq-topics-drawer.vue'
import ServiceopsServicesDrawer from '../serviceops-services-drawer.vue'
import ViewStatsDrawer from '../view-stats-drawer.vue'

const wrappers = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

async function mountList(component, resource) {
  const crud = fetchingCrudStub()
  const w = mountWithPlugins(component, {
    props: { resource },
    global: { stubs: { FlotoCrudContainer: crud.stub } },
  })
  wrappers.push(w)
  await flushPromises()
  return { w, crud }
}
const cell = (w, row, col) => w.find(`[data-row="${row}"] [data-col="${col}"]`).text()

describe.each([
  ['ElasticServicesList', ElasticServicesList],
  ['NginxPropertiesList', NginxPropertiesList],
])('%s', (_, component) => {
  it('flattens an array of properties into one row each', async () => {
    const { w, crud } = await mountList(component, {
      properties: [
        {
          name: 'es',
          state: 'running',
          status: 'ok',
          pid: 1,
          cpuPercentage: 12,
          memoryPercentage: 30,
        },
        { name: 'kibana' },
      ],
    })
    expect(crud.calls[0].total).toBe(2)
    expect(cell(w, 0, 'name')).toBe('es')
    expect(cell(w, 0, 'cpuPercentage')).toBe('12%')
    expect(cell(w, 0, 'memoryPercentage')).toBe('30%')
    expect(cell(w, 1, 'state')).toBe('---')
    expect(cell(w, 1, 'cpuPercentage')).toBe('0%')
    expect(cell(w, 1, 'memoryPercentage')).toBe('0%')
  })

  it('wraps a single properties object into one row', async () => {
    const { w, crud } = await mountList(component, {
      properties: { name: 'solo', state: 'up', cpuPercentage: 5 },
    })
    expect(crud.calls[0].total).toBe(1)
    expect(cell(w, 0, 'name')).toBe('solo')
    expect(cell(w, 0, 'state')).toBe('up')
  })

  it('gives each row a distinct id', async () => {
    const { crud } = await mountList(component, { properties: [{ name: 'a' }, { name: 'b' }] })
    const ids = crud.calls[0].items.map((i) => i.id)
    expect(new Set(ids).size).toBe(2)
  })
})

describe('NginxPropertiesList status/pid columns', () => {
  it('shows status and pid with a placeholder fallback', async () => {
    const { w } = await mountList(NginxPropertiesList, {
      properties: [{ name: 'n', status: 'active', pid: 77 }, { name: 'm' }],
    })
    expect(cell(w, 0, 'status')).toBe('active')
    expect(cell(w, 0, 'pid')).toBe('77')
    expect(cell(w, 1, 'status')).toBe('---')
    expect(cell(w, 1, 'pid')).toBe('---')
  })
})

describe('NsqTopicsList', () => {
  it('maps every topic and shows the table columns', async () => {
    const { w, crud } = await mountList(NsqTopicsList, {
      topics: [
        { topicName: 't1', messageCount: 3, readyCount: 1, requeueCount: 0, paused: false },
        { topicName: 't2' },
      ],
    })
    expect(crud.calls[0].items.map((i) => i.topicName)).toEqual(['t1', 't2'])
    expect(crud.calls[0].total).toBe(2)
    expect(w.findAll('.row')).toHaveLength(2)
  })

  it('returns an empty list for no topics', async () => {
    const { crud } = await mountList(NsqTopicsList, { topics: [] })
    expect(crud.calls[0]).toEqual({ items: [], total: 0 })
  })
})

describe('ServiceopsServicesList', () => {
  const services = [
    { name: 'api', state: 'run', pid: 4, cpuPercentage: '12%', memoryPercentage: '40%' },
    { name: 'idle' },
  ]

  it('shows placeholders and 0% for missing values', async () => {
    const { w } = await mountList(ServiceopsServicesList, { services })
    expect(cell(w, 0, 'name')).toBe('api')
    expect(cell(w, 0, 'pid')).toBe('4')
    expect(cell(w, 1, 'state')).toBe('---')
    expect(cell(w, 1, 'pid')).toBe('---')
    expect(cell(w, 1, 'cpuPercentage')).toBe('0%')
    expect(cell(w, 1, 'memoryPercentage')).toBe('0%')
  })

  it('emits a cpu chart request when the cpu value is clicked', async () => {
    const { w } = await mountList(ServiceopsServicesList, { services })
    await w.find('[data-row="0"] [data-col="cpuPercentage"] a').trigger('click')
    expect(w.emitted('view-chart')[0][0]).toEqual({
      systemMonitoringType: 'serviceops',
      field: 'cpuPercentage',
      serviceType: 'api',
      title: 'api',
    })
  })

  it('emits a memory chart request when the memory value is clicked', async () => {
    const { w } = await mountList(ServiceopsServicesList, { services })
    await w.find('[data-row="0"] [data-col="memoryPercentage"] a').trigger('click')
    expect(w.emitted('view-chart')[0][0]).toMatchObject({
      field: 'memoryPercentage',
      serviceType: 'api',
    })
  })

  it('has no chart link for zero values', async () => {
    const { w } = await mountList(ServiceopsServicesList, { services })
    expect(w.find('[data-row="1"] [data-col="cpuPercentage"] a').exists()).toBe(false)
  })
})

const ListStub = (name, props = ['resource']) => ({
  name,
  props,
  emits: ['view-chart'],
  template: `<div class="list">{{ resource ? 'has-resource' : 'no-resource' }}</div>`,
})

describe.each([
  ['ElasticServicesDrawer', ElasticServicesDrawer, 'ElasticServicesList', 'property'],
  ['NginxPropertiesDrawer', NginxPropertiesDrawer, 'NginxPropertiesList', 'property'],
  ['NsqTopicsDrawer', NsqTopicsDrawer, 'NsqTopicsList', 'topic'],
  ['ServiceopsServicesDrawer', ServiceopsServicesDrawer, 'ServiceopsServicesList', 'service'],
])('%s', (_, component, listName, title) => {
  const hide = vi.fn()
  const mountDrawer = (resource) => {
    const w = mountWithPlugins(component, {
      props: { resource },
      global: {
        stubs: {
          [listName]: ListStub(listName),
          FlotoDrawer: slotStub('FlotoDrawer', { slotProps: { actions: { hide } } }),
        },
      },
    })
    wrappers.push(w)
    return w
  }

  it('shows its title and hands the resource to the list', () => {
    const w = mountDrawer({ id: 1 })
    expect(w.find('[data-slot="title"]').text()).toBe(title)
    expect(w.find('.list').text()).toBe('has-resource')
  })

  it('emits hide when the drawer closes', () => {
    const w = mountDrawer({ id: 1 })
    w.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    expect(w.emitted('hide')).toHaveLength(1)
  })

  it('wires the Done button to the drawer hide callback', async () => {
    hide.mockClear()
    const w = mountDrawer({ id: 1 })
    await w.find('[data-slot="actions"] .stub-MButton').trigger('click')
    expect(hide).toHaveBeenCalledTimes(1)
    expect(w.find('[data-slot="actions"]').text()).toBe('done')
  })
})

describe('ServiceopsServicesDrawer', () => {
  it('re-emits view-chart from its list', () => {
    const w = mountWithPlugins(ServiceopsServicesDrawer, {
      props: { resource: { services: [] } },
      global: {
        stubs: {
          ServiceopsServicesList: ListStub('ServiceopsServicesList'),
          FlotoDrawer: slotStub('FlotoDrawer', { slotProps: { actions: { hide: vi.fn() } } }),
        },
      },
    })
    wrappers.push(w)
    w.findComponent({ name: 'ServiceopsServicesList' }).vm.$emit('view-chart', { field: 'cpu' })
    expect(w.emitted('view-chart')[0][0]).toEqual({ field: 'cpu' })
  })
})

describe('ViewStatsDrawer', () => {
  const mountIt = (resource) => {
    const hide = vi.fn()
    const w = mountWithPlugins(ViewStatsDrawer, {
      props: { resource },
      global: {
        stubs: { FlotoDrawer: slotStub('FlotoDrawer', { slotProps: { actions: { hide } } }) },
      },
    })
    wrappers.push(w)
    return { w, hide }
  }

  it('pretty-prints the parsed map stats json', () => {
    const { w } = mountIt({ localMapStatsJson: '{"hits":3,"misses":1}' })
    expect(w.find('pre').text()).toBe(JSON.stringify({ hits: 3, misses: 1 }, null, 2))
    expect(w.find('[data-slot="title"]').text()).toBe('stats')
  })

  it.each([[undefined], [{}], [{ localMapStatsJson: '' }]])('renders empty for %j', (resource) => {
    const { w } = mountIt(resource)
    expect(w.find('pre').text()).toBe('')
  })

  it('emits hide on close and calls hide from Done', async () => {
    const { w, hide } = mountIt({ localMapStatsJson: '{}' })
    w.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    expect(w.emitted('hide')).toHaveLength(1)
    await w.find('[data-slot="actions"] .stub-MButton').trigger('click')
    expect(hide).toHaveBeenCalled()
  })
})

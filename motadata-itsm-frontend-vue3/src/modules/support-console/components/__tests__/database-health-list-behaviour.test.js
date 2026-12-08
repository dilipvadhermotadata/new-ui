import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

const { api } = vi.hoisted(() => ({ api: { health: null } }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('../../api/application-stability-monitoring', () => ({
  getDatabaseHealthApi: (...a) => api.health(...a),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { fetchingCrudStub } from '@tests/helpers/fetching-crud'
import DatabaseHealthList from '../database-health-list.vue'

const wrappers = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

async function mountIt(response, props = {}) {
  api.health = vi.fn().mockResolvedValue(response)
  const crud = fetchingCrudStub()
  const w = mountWithPlugins(DatabaseHealthList, {
    props,
    global: { stubs: { FlotoCrudContainer: crud.stub } },
  })
  wrappers.push(w)
  await flushPromises()
  return { w, crud }
}
const cell = (w, row, col) => w.find(`[data-row="${row}"] [data-col="${col}"]`)

describe('DatabaseHealthList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('compares master and slave row counts table by table', async () => {
    const { w, crud } = await mountIt({
      masterServerTableProperties: [
        { tableName: 'ticket', count: 10 },
        { name: 'asset', rowCount: 5 },
      ],
      slaveServerTableProperties: [{ count: 10 }, { rowCount: 4 }],
    })
    expect(crud.calls[0].items.map((i) => [i.tableName, i.masterCount, i.slaveCount])).toEqual([
      ['ticket', 10, 10],
      ['asset', 5, 4],
    ])
    expect(crud.calls[0].total).toBe(2)
  })

  it('flags a mismatch with an error dot on both counts and nothing when they match', async () => {
    const { w } = await mountIt({
      masterServerTableProperties: [
        { tableName: 'a', count: 1 },
        { tableName: 'b', count: 2 },
      ],
      slaveServerTableProperties: [{ count: 9 }, { count: 2 }],
    })
    expect(cell(w, 0, 'masterCount').find('.stub-FlotoDot').exists()).toBe(true)
    expect(cell(w, 0, 'slaveCount').find('.stub-FlotoDot').exists()).toBe(true)
    expect(cell(w, 0, 'slaveCount').text()).toBe('9')
    expect(cell(w, 1, 'masterCount').find('.stub-FlotoDot').exists()).toBe(false)
    expect(cell(w, 1, 'slaveCount').find('.stub-FlotoDot').exists()).toBe(false)
  })

  it('treats a missing slave row and missing counts as zero', async () => {
    const { crud } = await mountIt({
      masterServerTableProperties: [{ tableName: 'a' }, { tableName: 'b', count: 3 }],
      slaveServerTableProperties: [],
    })
    expect(crud.calls[0].items.map((i) => [i.masterCount, i.slaveCount])).toEqual([
      [0, 0],
      [3, 0],
    ])
  })

  it('puts the server IPs in the count headers once loaded', async () => {
    const { w } = await mountIt({
      master: { ipAddress: '10.0.0.1' },
      slave: { ipAddress: '10.0.0.2' },
      masterServerTableProperties: [],
    })
    const cols = w.findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    expect(cols.map((c) => c.name.trim())).toEqual([
      'module',
      'master_count (10.0.0.1)',
      'slave_count (10.0.0.2)',
    ])
  })

  it('leaves headers bare when the servers report no IP', async () => {
    const { w } = await mountIt({
      master: {},
      slave: {},
      masterServerTableProperties: [],
    })
    const cols = w.findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    expect(cols.map((c) => c.name.trim())).toEqual(['module', 'master_count', 'slave_count'])
  })

  it('falls back to the resource prop when the API returns nothing', async () => {
    const { crud, w } = await mountIt(null, {
      resource: {
        master: { ipAddress: '1.1.1.1' },
        masterServerTableProperties: [{ tableName: 'x', count: 2 }],
        slaveServerTableProperties: [{ count: 2 }],
      },
    })
    expect(crud.calls[0].items[0]).toMatchObject({ tableName: 'x', masterCount: 2, slaveCount: 2 })
    expect(w.findComponent({ name: 'FlotoCrudContainer' }).props('columns')[1].name).toContain(
      '1.1.1.1'
    )
  })

  it('returns an empty table when there is no data at all', async () => {
    const { crud } = await mountIt(null)
    expect(crud.calls[0]).toEqual({ items: [], total: 0 })
  })
})

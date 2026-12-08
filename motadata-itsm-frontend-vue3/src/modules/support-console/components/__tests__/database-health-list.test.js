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
vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => 'gid') }))
vi.mock('@utils/color', () => ({ colors: { error: '#f00' } }))

const mockGetDatabaseHealthApi = vi.fn()
vi.mock('../../api/application-stability-monitoring', () => ({
  getDatabaseHealthApi: (...a) => mockGetDatabaseHealthApi(...a),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import DatabaseHealthList from '../database-health-list.vue'

describe('database-health-list.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetDatabaseHealthApi.mockResolvedValue({})
  })

  it('mounts without resource', () => {
    expect(shallowMountWithPlugins(DatabaseHealthList).exists()).toBe(true)
  })

  it('mounts with resource', () => {
    expect(
      shallowMountWithPlugins(DatabaseHealthList, { props: { resource: { id: 1 } } }).exists()
    ).toBe(true)
  })

  it('tableColumns has 3 columns (module, master, slave)', () => {
    const w = shallowMountWithPlugins(DatabaseHealthList)
    const cols = w.vm.$.setupState.tableColumns
    expect(cols.map((c) => c.key)).toEqual(['tableName', 'masterCount', 'slaveCount'])
  })

  it('tableColumns master/slave headers reflect server IPs once set', async () => {
    const w = shallowMountWithPlugins(DatabaseHealthList)
    w.vm.$.setupState.masterServerIp = '10.0.0.1'
    w.vm.$.setupState.slaveServerIp = '10.0.0.2'
    await w.vm.$nextTick()
    const cols = w.vm.$.setupState.tableColumns
    expect(cols.find((c) => c.key === 'masterCount').name).toContain('10.0.0.1')
    expect(cols.find((c) => c.key === 'slaveCount').name).toContain('10.0.0.2')
  })

  it('getDatabaseHealth maps API table properties to row items', async () => {
    mockGetDatabaseHealthApi.mockResolvedValueOnce({
      master: { ipAddress: '10.0.0.1' },
      slave: { ipAddress: '10.0.0.2' },
      masterServerTableProperties: [
        { tableName: 'tickets', count: 100 },
        { name: 'users', rowCount: 50 },
      ],
      slaveServerTableProperties: [
        { tableName: 'tickets', count: 95 },
        { name: 'users', rowCount: 50 },
      ],
    })
    const w = shallowMountWithPlugins(DatabaseHealthList)
    const result = await w.vm.$.setupState.getDatabaseHealth()
    expect(result.total).toBe(2)
    expect(result.items[0]).toEqual({ id: 'gid', tableName: 'tickets', masterCount: 100, slaveCount: 95 })
    expect(result.items[1]).toEqual({ id: 'gid', tableName: 'users', masterCount: 50, slaveCount: 50 })
    expect(w.vm.$.setupState.masterServerIp).toBe('10.0.0.1')
    expect(w.vm.$.setupState.slaveServerIp).toBe('10.0.0.2')
  })

  it('getDatabaseHealth falls back to props.resource when API returns null', async () => {
    mockGetDatabaseHealthApi.mockResolvedValueOnce(null)
    const w = shallowMountWithPlugins(DatabaseHealthList, {
      props: {
        resource: {
          master: { ipAddress: 'r-master' },
          slave: { ipAddress: 'r-slave' },
          masterServerTableProperties: [{ tableName: 'a', count: 1 }],
          slaveServerTableProperties: [{ tableName: 'a', count: 1 }],
        },
      },
    })
    const result = await w.vm.$.setupState.getDatabaseHealth()
    expect(result.items[0].tableName).toBe('a')
    expect(w.vm.$.setupState.masterServerIp).toBe('r-master')
  })

  it('handles missing master/slave data gracefully', async () => {
    mockGetDatabaseHealthApi.mockResolvedValueOnce({
      masterServerTableProperties: [{ tableName: 'orphan', count: 5 }],
    })
    const w = shallowMountWithPlugins(DatabaseHealthList)
    const result = await w.vm.$.setupState.getDatabaseHealth()
    expect(result.items[0]).toEqual({ id: 'gid', tableName: 'orphan', masterCount: 5, slaveCount: 0 })
  })

  it('returns empty items array when no master/slave properties', async () => {
    mockGetDatabaseHealthApi.mockResolvedValueOnce({})
    const w = shallowMountWithPlugins(DatabaseHealthList)
    const result = await w.vm.$.setupState.getDatabaseHealth()
    expect(result.items).toEqual([])
    expect(result.total).toBe(0)
  })
})

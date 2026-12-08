import { describe, it, expect, vi, beforeEach } from 'vitest'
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

const mockGetDatabaseBackupApi = vi.fn()
const mockBackupNowApi = vi.fn()
const mockDeleteDatabaseBackupApi = vi.fn()
vi.mock('../../api/database-backup-api', () => ({
  getDatabaseBackupApi: (...a) => mockGetDatabaseBackupApi(...a),
  backupNowApi: (...a) => mockBackupNowApi(...a),
  deleteDatabaseBackupApi: (...a) => mockDeleteDatabaseBackupApi(...a),
}))

vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))
vi.mock('@/filters/bytes', () => ({ default: (v, u) => `${v}${u}` }))

vi.mock('../database-backup-schedule.vue', () => ({
  default: { name: 'DatabaseBackupSchedule', template: '<div />', props: ['configData'], emits: ['refresh'] },
}))
vi.mock('../database-backup-setting.vue', () => ({
  default: { name: 'DatabaseBackupSetting', template: '<div />', props: ['configData'], emits: ['refresh'] },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import DatabaseBackupList from '../database-backup-list.vue'

describe('database-backup-list.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetDatabaseBackupApi.mockResolvedValue({
      items: [{ dbBackupFileName: 'a.gz', dbBackupSize: 1024, dbBackupDate: '2025-01-01' }],
      total: 1,
      configData: { dbBackupLocation: 's3', backupEntriesRetainCount: 5 },
    })
    mockBackupNowApi.mockResolvedValue({})
    mockDeleteDatabaseBackupApi.mockResolvedValue({})
  })

  it('mounts', () => {
    expect(shallowMountWithPlugins(DatabaseBackupList).exists()).toBe(true)
  })

  it('initializes with default configData', () => {
    const w = shallowMountWithPlugins(DatabaseBackupList)
    expect(w.vm.$.setupState.configData).toEqual({
      dbBackupLocation: 'local',
      backupEntriesRetainCount: 10,
    })
  })

  it('tableColumns exposes expected keys', () => {
    const w = shallowMountWithPlugins(DatabaseBackupList)
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['dbBackupFileName', 'dbBackupFolderPath', 'dbBackupDate', 'dbBackupSize', 'actions'])
  })

  it('getDatabaseBackup returns items+total and updates configData', async () => {
    const w = shallowMountWithPlugins(DatabaseBackupList)
    const result = await w.vm.$.setupState.getDatabaseBackup()
    expect(mockGetDatabaseBackupApi).toHaveBeenCalled()
    expect(result.items).toHaveLength(1)
    expect(result.total).toBe(1)
    expect(w.vm.$.setupState.configData).toEqual({ dbBackupLocation: 's3', backupEntriesRetainCount: 5 })
  })

  it('backupNow calls API and refreshes the list', async () => {
    const w = shallowMountWithPlugins(DatabaseBackupList)
    // The .then() chain inside backupNow() invokes refresh(), which calls
    // listRef.value?.refresh(). The rendered FlotoCrudContainer stub has no
    // .refresh method, so attach one before triggering.
    const refreshSpy = vi.fn()
    w.vm.$.setupState.listRef = { refresh: refreshSpy }
    w.vm.$.setupState.backupNow()
    await flushPromises()
    expect(mockBackupNowApi).toHaveBeenCalled()
    expect(refreshSpy).toHaveBeenCalled()
  })

  it('deleteDatabaseBackup calls API with file name', async () => {
    const w = shallowMountWithPlugins(DatabaseBackupList)
    await w.vm.$.setupState.deleteDatabaseBackup({ dbBackupFileName: 'mydb.gz' })
    expect(mockDeleteDatabaseBackupApi).toHaveBeenCalledWith('mydb.gz')
  })

  it('refresh is exposed and is a function', () => {
    const w = shallowMountWithPlugins(DatabaseBackupList)
    expect(typeof w.vm.$.setupState.refresh).toBe('function')
  })
})

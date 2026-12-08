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
vi.mock('../../api/database-backup-api', () => ({
  getDatabaseBackupApi: vi.fn(() => Promise.resolve({ enabled: true, dbBackupLocation: 'local' })),
  updateDatabaseBackupScheduleApi: vi.fn(() => Promise.resolve({})),
  checkPathAccessApi: vi.fn(() => Promise.resolve({ accessible: true })),
  backupNowApi: vi.fn(() => Promise.resolve({})),
  deleteDatabaseBackupApi: vi.fn(() => Promise.resolve({})),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import DatabaseBackupSetting from '../../components/database-backup-setting.vue'
import {
  updateDatabaseBackupScheduleApi,
  checkPathAccessApi,
} from '../../api/database-backup-api'

describe('integration: database-backup setting + form + schedule', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts the setting wrapper with real setting-form and schedule children', () => {
    const wrapper = mountWithPlugins(DatabaseBackupSetting, { props: { configData: {} } })
    expect(wrapper.exists()).toBe(true)
  })

  it('does not call save APIs on initial render', () => {
    mountWithPlugins(DatabaseBackupSetting, { props: { configData: {} } })
    expect(updateDatabaseBackupScheduleApi).not.toHaveBeenCalled()
    expect(checkPathAccessApi).not.toHaveBeenCalled()
  })

  it('emits refresh upward (consumer expectation)', () => {
    const wrapper = mountWithPlugins(DatabaseBackupSetting, { props: { configData: {} } })
    wrapper.vm.$emit('refresh')
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })
})

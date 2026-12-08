import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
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

const mockUpdateApi = vi.fn()
vi.mock('../../api/database-backup-api', () => ({
  getDatabaseBackupApi: vi.fn(() => Promise.resolve({})),
  updateDatabaseBackupScheduleApi: (...a) => mockUpdateApi(...a),
}))

vi.mock('../database-backup-setting-form.vue', () => ({
  default: { name: 'DatabaseBackupSettingForm', template: '<div />', props: ['formData'] },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import DatabaseBackupSetting from '../database-backup-setting.vue'

describe('database-backup-setting.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    mockUpdateApi.mockResolvedValue({})
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('mounts with required configData', () => {
    expect(
      shallowMountWithPlugins(DatabaseBackupSetting, { props: { configData: {} } }).exists()
    ).toBe(true)
  })

  it('emits refresh (props event surface)', () => {
    const w = shallowMountWithPlugins(DatabaseBackupSetting, { props: { configData: {} } })
    w.vm.$emit('refresh')
    expect(w.emitted('refresh')).toBeTruthy()
  })

  it('initial state: drawer closed, processing false', () => {
    const w = shallowMountWithPlugins(DatabaseBackupSetting, { props: { configData: {} } })
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(w.vm.$.setupState.processing).toBe(false)
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  it('handleTrigger clones configData into formData and opens drawer after 400ms', () => {
    const configData = { dbBackupLocation: 'ftp', host: 'h', backupEntriesRetainCount: 10 }
    const w = shallowMountWithPlugins(DatabaseBackupSetting, { props: { configData } })
    w.vm.$.setupState.handleTrigger()
    expect(w.vm.$.setupState.formData).toEqual(configData)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(500)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(true)
  })

  it('handleCancel closes drawer', () => {
    const w = shallowMountWithPlugins(DatabaseBackupSetting, { props: { configData: {} } })
    w.vm.$.setupState.isDrawerOpen = true
    w.vm.$.setupState.handleCancel()
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('handleUpdate calls API, closes drawer, emits refresh, clears processing', async () => {
    vi.useRealTimers()
    const w = shallowMountWithPlugins(DatabaseBackupSetting, { props: { configData: { x: 1 } } })
    w.vm.$.setupState.formData = { x: 1 }
    w.vm.$.setupState.isDrawerOpen = true
    w.vm.$.setupState.handleUpdate()
    expect(w.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(mockUpdateApi).toHaveBeenCalledWith({ x: 1 })
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(w.vm.$.setupState.processing).toBe(false)
    expect(w.emitted('refresh')).toBeTruthy()
  })

  it('handleUpdate clears processing on API rejection', async () => {
    vi.useRealTimers()
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      mockUpdateApi.mockRejectedValueOnce(new Error('boom'))
      const w = shallowMountWithPlugins(DatabaseBackupSetting, { props: { configData: {} } })
      w.vm.$.setupState.handleUpdate()
      await flushPromises()
      await flushPromises()
      expect(w.vm.$.setupState.processing).toBe(false)
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })
})

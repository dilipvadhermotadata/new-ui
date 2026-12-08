import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k, p) => (p ? `${k}:${p.resource}` : k)),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@data/report', () => ({
  transformFlotoSchedule: vi.fn((s) => ({ schedule: s.flotoSchedule })),
  tranformFlotoScheduleForServer: vi.fn((s) => ({ server: s })),
}))
vi.mock('@motadata/ui', () => ({
  errorNotification: vi.fn(),
  successNotification: vi.fn(),
}))
vi.mock('@data/database-backup', () => ({
  transformDatabaseBackup: vi.fn((d) => ({ ...d, mapped: true })),
}))

import api from '@api'
import { errorNotification, successNotification } from '@motadata/ui'
import {
  getDatabaseBackupApi,
  backupNowApi,
  checkPathAccessApi,
  updateDatabaseBackupScheduleApi,
  deleteDatabaseBackupApi,
} from '../database-backup-api'

describe('database-backup-api requests', () => {
  beforeEach(() => vi.resetAllMocks())

  describe('getDatabaseBackupApi', () => {
    it('GETs the config and maps entries, total, config and schedule', async () => {
      api.get.mockResolvedValue({
        dbBackupEntry: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
        disabled: false,
        dbBackupLocation: 'ftp',
        flotoSchedule: { frequency: 'daily' },
      })
      const res = await getDatabaseBackupApi()
      expect(api.get).toHaveBeenCalledWith('/dbbackupconfig/get')
      expect(res.items).toEqual([
        { id: 1, mapped: true },
        { id: 2, mapped: true },
      ])
      expect(res.total).toBe(2)
      expect(res.configData).toMatchObject({
        enabled: true,
        dbBackupLocation: 'ftp',
        schedule: { frequency: 'daily' },
      })
    })

    it('returns an empty list and no schedule when the server sends neither', async () => {
      api.get.mockResolvedValue({ disabled: true })
      const res = await getDatabaseBackupApi()
      expect(res.items).toEqual([])
      expect(res.configData.enabled).toBe(false)
      expect('schedule' in res.configData).toBe(false)
    })
  })

  describe('backupNowApi', () => {
    it('POSTs a backup request and maps the returned list', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 9 }], totalCount: 1 })
      const res = await backupNowApi()
      expect(api.post).toHaveBeenCalledWith('/dbbackupconfig/backup')
      expect(res).toEqual({ items: [{ id: 9, mapped: true }], total: 1 })
    })

    it('handles a response without objectList', async () => {
      api.post.mockResolvedValue({})
      expect((await backupNowApi()).items).toEqual([])
    })
  })

  describe('checkPathAccessApi', () => {
    it('posts silently and shows the server message on success', async () => {
      api.post.mockResolvedValue({ userMessage: 'Path is writable' })
      await checkPathAccessApi({ path: '/x' })
      expect(api.post).toHaveBeenCalledWith(
        '/dbbackupconfig/checkaccess',
        { path: '/x' },
        { notify: false }
      )
      expect(successNotification).toHaveBeenCalledWith({ message: 'Path is writable' })
      expect(errorNotification).not.toHaveBeenCalled()
    })

    it('shows the server userMessage as the error description', async () => {
      api.post.mockRejectedValue({ response: { data: { userMessage: 'No access' } } })
      await checkPathAccessApi({})
      expect(errorNotification).toHaveBeenCalledWith({
        message: 'failed',
        description: 'No access',
      })
    })

    it('still notifies when the error carries no response body', async () => {
      api.post.mockRejectedValue(new Error('network'))
      await checkPathAccessApi({})
      expect(errorNotification).toHaveBeenCalledWith({
        message: 'failed',
        description: undefined,
      })
    })
  })

  describe('updateDatabaseBackupScheduleApi', () => {
    const data = {
      enabled: true,
      schedule: { frequency: 'daily' },
      dbBackupLocation: 'ftp',
      host: 'h',
      port: '22',
      backupEntriesRetainCount: 3,
    }

    it('PATCHes schedule, disabled flag and the full config', async () => {
      api.patch.mockResolvedValue({ id: 1 })
      const res = await updateDatabaseBackupScheduleApi(data)
      const [url, body, opts] = api.patch.mock.calls[0]
      expect(url).toBe('/dbbackupconfig')
      expect(body.flotoSchedule).toEqual({ server: { frequency: 'daily' } })
      expect(body.disabled).toBe(false)
      expect(body.dbBackupLocation).toBe('ftp')
      expect(body.ftpConfiguration).toMatchObject({ host: 'h', port: 22 })
      expect(body.backupEntriesRetainCount).toBe(3)
      expect(opts.message).toBe('updated_successfully: database_backup_settings')
      expect(res).toEqual({ id: 1, mapped: true })
    })

    it('sends only schedule and disabled when scheduleOnly', async () => {
      api.patch.mockResolvedValue({})
      await updateDatabaseBackupScheduleApi(data, 'custom message', true)
      const [, body, opts] = api.patch.mock.calls[0]
      expect(Object.keys(body).sort()).toEqual(['disabled', 'flotoSchedule'])
      expect(opts.message).toBe('custom message')
    })

    it('sends a null schedule when none is set and disabled when not enabled', async () => {
      api.patch.mockResolvedValue({})
      await updateDatabaseBackupScheduleApi({ enabled: false }, undefined, true)
      expect(api.patch.mock.calls[0][1]).toEqual({ flotoSchedule: null, disabled: true })
    })
  })

  describe('deleteDatabaseBackupApi', () => {
    it('requests removal by file name with a success message', async () => {
      api.get.mockResolvedValue({})
      await deleteDatabaseBackupApi('backup-1.zip')
      expect(api.get).toHaveBeenCalledWith('/dbbackupconfig/removebackupentry', {
        params: { dbbackupfileName: 'backup-1.zip' },
        message: 'deleted_successfully:database_backup',
      })
    })
  })
})

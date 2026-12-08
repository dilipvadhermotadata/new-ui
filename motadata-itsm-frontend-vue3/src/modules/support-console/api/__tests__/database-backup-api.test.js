import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@data/report', () => ({
  transformFlotoSchedule: vi.fn((s) => ({ ...s, _scheduled: true })),
  tranformFlotoScheduleForServer: vi.fn((s) => ({ ...s, _server: true })),
}))
vi.mock('@motadata/ui', () => ({
  errorNotification: vi.fn(),
  successNotification: vi.fn(),
}))
vi.mock('@data/database-backup', () => ({
  transformDatabaseBackup: vi.fn((d) => ({ ...d, _backup: true })),
}))

import api from '@api'
import {
  transformDatabaseBackupConfig,
  transformDatabaseBackupConfigForServer,
  getDatabaseBackupApi,
  backupNowApi,
  checkPathAccessApi,
  updateDatabaseBackupScheduleApi,
  deleteDatabaseBackupApi,
} from '../database-backup-api'

describe('database-backup-api', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('transformDatabaseBackupConfig (server → client)', () => {
    it('inverts disabled to enabled', () => {
      const result = transformDatabaseBackupConfig({ disabled: false })
      expect(result.enabled).toBe(true)
      expect('disabled' in result).toBe(false)
    })

    it('flattens ftpConfiguration onto root when present', () => {
      const result = transformDatabaseBackupConfig({
        disabled: false,
        ftpConfiguration: { host: 'h', username: 'u', password: 'p', backupFoldetPath: '/x' },
      })
      expect(result.host).toBe('h')
      expect(result.username).toBe('u')
      expect(result.password).toBe('p')
      expect(result.backupFoldetPath).toBe('/x')
    })

    it('maps ftpConfiguration.port when present', () => {
      const result = transformDatabaseBackupConfig({
        disabled: false,
        ftpConfiguration: { host: 'h', port: 2222 },
      })
      expect(result.port).toBe(2222)
    })

    it('omits port when ftpConfiguration.port is null (legacy config)', () => {
      const result = transformDatabaseBackupConfig({
        disabled: false,
        ftpConfiguration: { host: 'h', port: null },
      })
      expect('port' in result).toBe(false)
    })

    it('omits ftp fields when ftpConfiguration is missing', () => {
      const result = transformDatabaseBackupConfig({ disabled: false })
      expect(result.host).toBeUndefined()
    })

    it('passes through dbBackupLocation, localdbbackupFolderPath, retainCount', () => {
      const result = transformDatabaseBackupConfig({
        disabled: true,
        dbBackupLocation: 'local',
        localdbbackupFolderPath: '/p',
        backupEntriesRetainCount: 5,
      })
      expect(result.dbBackupLocation).toBe('local')
      expect(result.localdbbackupFolderPath).toBe('/p')
      expect(result.backupEntriesRetainCount).toBe(5)
      expect(result.enabled).toBe(false)
    })
  })

  describe('transformDatabaseBackupConfigForServer (client → server)', () => {
    it('inverts enabled to disabled', () => {
      const result = transformDatabaseBackupConfigForServer({ enabled: true })
      expect(result.disabled).toBe(false)
    })

    it('groups host/username/password/backupFoldetPath under ftpConfiguration', () => {
      const result = transformDatabaseBackupConfigForServer({
        enabled: true,
        host: 'h',
        username: 'u',
        password: 'p',
        backupFoldetPath: '/x',
      })
      expect(result.ftpConfiguration).toEqual({
        host: 'h',
        port: null,
        username: 'u',
        password: 'p',
        backupFoldetPath: '/x',
      })
    })

    it('passes a numeric port through', () => {
      const result = transformDatabaseBackupConfigForServer({ enabled: true, port: 2222 })
      expect(result.ftpConfiguration.port).toBe(2222)
    })

    it('coerces a stringified numeric port to a number', () => {
      const result = transformDatabaseBackupConfigForServer({ enabled: true, port: '2222' })
      expect(result.ftpConfiguration.port).toBe(2222)
    })

    it('normalizes an empty-string port to null (blank → BE default 22)', () => {
      const result = transformDatabaseBackupConfigForServer({ enabled: true, port: '' })
      expect(result.ftpConfiguration.port).toBeNull()
    })

    it('normalizes an undefined port to null', () => {
      const result = transformDatabaseBackupConfigForServer({ enabled: true })
      expect(result.ftpConfiguration.port).toBeNull()
    })

    it('passes host/username/password/backupFoldetPath through as undefined when absent (guarded upstream by scheduleOnly on schedule-only save)', () => {
      const result = transformDatabaseBackupConfigForServer({
        enabled: true,
        frequency: 'daily',
      })
      expect('host' in result.ftpConfiguration).toBe(true)
      expect(result.ftpConfiguration.host).toBeUndefined()
      expect('username' in result.ftpConfiguration).toBe(true)
      expect(result.ftpConfiguration.username).toBeUndefined()
      expect('password' in result.ftpConfiguration).toBe(true)
      expect(result.ftpConfiguration.password).toBeUndefined()
      expect('backupFoldetPath' in result.ftpConfiguration).toBe(true)
      expect(result.ftpConfiguration.backupFoldetPath).toBeUndefined()
    })
  })

  describe('getDatabaseBackupApi', () => {
    it('is a callable function', () => {
      expect(typeof getDatabaseBackupApi).toBe('function')
    })
  })

  describe('backupNowApi', () => {
    it('is a callable function', () => {
      expect(typeof backupNowApi).toBe('function')
    })
  })

  describe('checkPathAccessApi', () => {
    it('is a callable function', () => {
      expect(typeof checkPathAccessApi).toBe('function')
    })
  })

  describe('updateDatabaseBackupScheduleApi', () => {
    it('is a callable function', () => {
      expect(typeof updateDatabaseBackupScheduleApi).toBe('function')
    })

    it('includes ftpConfiguration/dbBackupLocation when scheduleOnly is false (default, settings save)', async () => {
      api.patch.mockResolvedValue({})
      await updateDatabaseBackupScheduleApi({
        schedule: { frequency: 'daily' },
        enabled: true,
        dbBackupLocation: 'ftp',
        host: 'h',
        password: 'p',
      })
      const [, body] = api.patch.mock.calls[0]
      expect('ftpConfiguration' in body).toBe(true)
      expect('dbBackupLocation' in body).toBe(true)
      expect(body.ftpConfiguration.password).toBe('p')
    })

    it('PATCHes only flotoSchedule and disabled when scheduleOnly is true, never ftpConfiguration/dbBackupLocation (Bug: schedule save wiping FTP settings)', async () => {
      api.patch.mockResolvedValue({})
      await updateDatabaseBackupScheduleApi(
        {
          schedule: { frequency: 'daily' },
          enabled: true,
          host: 'should-not-leak',
          password: 'should-not-leak',
        },
        undefined,
        true
      )
      const [, body] = api.patch.mock.calls[0]
      expect(Object.keys(body).sort()).toEqual(['disabled', 'flotoSchedule'])
      expect(body.disabled).toBe(false)
    })
  })

  describe('deleteDatabaseBackupApi', () => {
    it('is a callable function', () => {
      expect(typeof deleteDatabaseBackupApi).toBe('function')
    })
  })
})

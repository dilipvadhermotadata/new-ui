import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@data/data-archive', () => ({
  transformDataArchive: vi.fn((d) => ({ ...d, _archive: true })),
  transformDataArchiveForServer: vi.fn((d) => ({ ...d, _server: true })),
  transformDataPurge: vi.fn((d) => ({ ...d, _purge: true })),
  transformDataPurgeForServer: vi.fn((d) => ({ ...d, _server: true })),
  transformNetworkTroubleshooting: vi.fn((d) => ({ ...d, _network: true })),
  transformNetworkTroubleshootingForServer: vi.fn((d) => ({ ...d, _server: true })),
}))
vi.mock('@data/asset-change-log-archive', () => ({
  transformAssetChangeLogArchive: vi.fn((d) => ({ ...d, _changeLog: true })),
  transformAssetChangeLogArchiveForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import {
  getAutoArchiveApi,
  updateAutoArchiveApi,
  getAutoPurgeApi,
  updateAutoPurgeApi,
  networkTroubleshootingApi,
  getAssetChangeLogArchiveApi,
  updateAssetChangeLogArchiveApi,
} from '../data-archive-api'

describe('data-archive-api', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getAutoArchiveApi', () => {
    it('GETs {moduleName}/autoarchive', async () => {
      api.get.mockResolvedValueOnce({})
      await getAutoArchiveApi('ticket')
      expect(api.get).toHaveBeenCalledWith('ticket/autoarchive')
    })
  })

  describe('updateAutoArchiveApi', () => {
    it('PATCHes /autoarchive/{id}', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateAutoArchiveApi({ id: 5, model: 'ticket' })
      expect(api.patch).toHaveBeenCalledWith(
        '/autoarchive/5',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('getAutoPurgeApi', () => {
    it('GETs {moduleName}/autopurge', async () => {
      api.get.mockResolvedValueOnce({})
      await getAutoPurgeApi('ticket')
      expect(api.get).toHaveBeenCalledWith('ticket/autopurge')
    })
  })

  describe('updateAutoPurgeApi', () => {
    it('PATCHes /autopurge/{id}', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateAutoPurgeApi({ id: 7, model: 'ticket' })
      expect(api.patch).toHaveBeenCalledWith(
        '/autopurge/7',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('networkTroubleshootingApi', () => {
    it('is a callable function', () => {
      expect(typeof networkTroubleshootingApi).toBe('function')
    })
  })

  describe('getAssetChangeLogArchiveApi', () => {
    it('is a callable function', () => {
      expect(typeof getAssetChangeLogArchiveApi).toBe('function')
    })
  })

  describe('updateAssetChangeLogArchiveApi', () => {
    it('is a callable function', () => {
      expect(typeof updateAssetChangeLogArchiveApi).toBe('function')
    })
  })
})

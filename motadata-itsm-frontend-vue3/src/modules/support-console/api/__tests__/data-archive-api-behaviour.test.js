import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k, p) => (p ? `${k}:${p.resource}` : k)),
  getRootPluaralTranslator: vi.fn(() => (k, p) => (p ? `${k}(${p.model})` : k)),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@data/data-archive', () => ({
  transformDataArchive: vi.fn((d) => ({ ...d, a: 1 })),
  transformDataArchiveForServer: vi.fn((d) => ({ ...d, srv: 1 })),
  transformDataPurge: vi.fn((d) => ({ ...d, p: 1 })),
  transformDataPurgeForServer: vi.fn((d) => ({ ...d, srv: 1 })),
  transformNetworkTroubleshooting: vi.fn((d) => ({ ...d, net: 1 })),
  transformNetworkTroubleshootingForServer: vi.fn((d) => ({ ...d, srv: 1 })),
}))
vi.mock('@data/asset-change-log-archive', () => ({
  transformAssetChangeLogArchive: vi.fn((d) => ({ ...d, log: 1 })),
  transformAssetChangeLogArchiveForServer: vi.fn((d) => ({ ...d, srv: 1 })),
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

describe('data-archive-api results and messages', () => {
  beforeEach(() => vi.resetAllMocks())

  it('returns the transformed archive config', async () => {
    api.get.mockResolvedValue({ id: 1 })
    expect(await getAutoArchiveApi('request')).toEqual({ id: 1, a: 1 })
  })

  it('saves the archive config and names the model in the success message', async () => {
    api.patch.mockResolvedValue({ id: 5 })
    const res = await updateAutoArchiveApi({ id: 5, model: 'request' })
    expect(api.patch).toHaveBeenCalledWith(
      '/autoarchive/5',
      { id: 5, model: 'request', srv: 1 },
      { message: 'updated_successfully:model_archive(request)' }
    )
    expect(res).toEqual({ id: 5, a: 1 })
  })

  it('returns the transformed purge config', async () => {
    api.get.mockResolvedValue({ id: 2 })
    expect(await getAutoPurgeApi('email')).toEqual({ id: 2, p: 1 })
  })

  it('saves the purge config and names the model in the success message', async () => {
    api.patch.mockResolvedValue({ id: 7 })
    const res = await updateAutoPurgeApi({ id: 7, model: 'email' })
    expect(api.patch).toHaveBeenCalledWith(
      '/autopurge/7',
      { id: 7, model: 'email', srv: 1 },
      { message: 'updated_successfully:model_purge(email)' }
    )
    expect(res).toEqual({ id: 7, p: 1 })
  })

  it('runs a network diagnosis and returns the transformed result', async () => {
    api.post.mockResolvedValue({ output: 'ok' })
    const res = await networkTroubleshootingApi({ host: 'h' })
    expect(api.post).toHaveBeenCalledWith(
      '/network/troubleshooting',
      { host: 'h', srv: 1 },
      { message: 'executed_successfully:network_diagnosis' }
    )
    expect(res).toEqual({ output: 'ok', net: 1 })
  })

  it('reads the asset change log archive', async () => {
    api.get.mockResolvedValue({ archive: true })
    expect(await getAssetChangeLogArchiveApi()).toEqual({ archive: true, log: 1 })
    expect(api.get).toHaveBeenCalledWith('/changelog/autoarchive')
  })

  it('patches the asset change log archive with a success message', async () => {
    api.patch.mockResolvedValue({ archive: false })
    const res = await updateAssetChangeLogArchiveApi({ archive: false })
    expect(api.patch).toHaveBeenCalledWith(
      '/changelog/autoarchive',
      { archive: false, srv: 1 },
      { message: 'updated_successfully:change_log_archive' }
    )
    expect(res).toEqual({ archive: false, log: 1 })
  })
})

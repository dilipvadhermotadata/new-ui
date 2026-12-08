import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
  buildNameFilterQuery: vi.fn((n) => ({ name: n })),
}))
vi.mock('@/data/network-scan', () => ({
  transformNetworkScan: vi.fn((d) => ({ id: d.id, name: d.name, type: d.networkType })),
  transformNetworkScanForServer: vi.fn((d) => ({ ...d })),
}))
vi.mock('@/data/credentials', () => ({
  transformCredentials: vi.fn((d) => ({ id: d.id, name: d.name })),
  transformCredentialsForServer: vi.fn((d) => ({ ...d })),
}))
vi.mock('@/data/domain-scan', () => ({
  transformDomainScan: vi.fn((d) => ({ id: d.id, name: d.name })),
  transformDomainScanForServer: vi.fn((d) => ({ ...d })),
}))

import Api from '@api'
import { getNetworkScanApi, createNetworkScanApi, runNowDiscoveryApi, deleteNetworkScanApi } from '../../api/network-scan-api'
import { getCredentialsApi, createCredentialsApi } from '../../api/credentials-api'
import { getDomainScanApi, createDomainScanApi } from '../../api/domain-scan-api'

describe('Discovery Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  describe('Network Scan flow', () => {
    it('lists network scans', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1, name: 'Office Scan', networkType: 'ip_range_network' }], totalCount: 1 })
      const result = await getNetworkScanApi({}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith('/network/search/byqual', expect.any(Object), expect.any(Object))
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('creates a network scan config', async () => {
      Api.post.mockResolvedValueOnce({ id: 2, name: 'New Scan' })
      const result = await createNetworkScanApi({ name: 'New Scan', ipRange: '192.168.1.0/24' })
      expect(Api.post).toHaveBeenCalledWith('/network', expect.any(Object), expect.any(Object))
      expect(result).toHaveProperty('id', 2)
    })

    it('triggers immediate discovery run', async () => {
      Api.post.mockResolvedValueOnce({ id: 3, status: 'running' })
      await runNowDiscoveryApi(3, 'discover_new_asset', null)
      expect(Api.post).toHaveBeenCalledWith(
        '/network/3/runnow/discover_new_asset',
        expect.objectContaining({ addAssetInCmdb: false }),
        expect.any(Object)
      )
    })

    it('triggers run with addAssetInCmdb = true', async () => {
      Api.post.mockResolvedValueOnce({ id: 4 })
      await runNowDiscoveryApi(4, 'discover_new_asset', null, true)
      expect(Api.post).toHaveBeenCalledWith(
        '/network/4/runnow/discover_new_asset',
        expect.objectContaining({ addAssetInCmdb: true }),
        expect.any(Object)
      )
    })

    it('deletes a network scan config', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteNetworkScanApi(5)
      expect(Api.delete).toHaveBeenCalledWith('/network/5', expect.any(Object))
    })
  })

  describe('Credentials flow', () => {
    it('lists credentials', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1, name: 'WMI Cred' }], totalCount: 1 })
      const result = await getCredentialsApi({}, 10, 0)
      expect(result.items).toHaveLength(1)
    })

    it('creates new credentials', async () => {
      Api.post.mockResolvedValueOnce({ id: 5, name: 'SSH Key' })
      const result = await createCredentialsApi({ name: 'SSH Key', discoveryType: 'ssh' })
      expect(Api.post).toHaveBeenCalledWith('/credential', expect.any(Object), expect.any(Object))
      expect(result).toHaveProperty('id', 5)
    })

    it('filters credentials by discovery type', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCredentialsApi({ discoveryType: 'wmi' }, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/credential/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
    })
  })

  describe('Domain Scan flow', () => {
    it('lists domain scans', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1, name: 'Corp Domain' }], totalCount: 1 })
      const result = await getDomainScanApi({}, 10, 0)
      expect(result.items).toHaveLength(1)
    })

    it('creates a domain scan', async () => {
      Api.post.mockResolvedValueOnce({ id: 7, name: 'New Domain' })
      const result = await createDomainScanApi({ name: 'New Domain' })
      expect(result).toHaveProperty('id', 7)
    })
  })
})

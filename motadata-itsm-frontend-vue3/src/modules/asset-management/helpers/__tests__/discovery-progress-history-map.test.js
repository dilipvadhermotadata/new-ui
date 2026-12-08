import { describe, it, expect, vi } from 'vitest'

const { tcSpy } = vi.hoisted(() => ({ tcSpy: vi.fn((key) => key) }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => tcSpy),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

import { discoveryProgressHistoryMap } from '../discovery-progress-history-map'

const item = (overrides = {}) => ({
  totalAssets: 100,
  discoveredAssets: 80,
  notDiscoveredAssets: 20,
  pingableAssets: 90,
  notPingableAssets: 10,
  networkScanType: 'ip_range_network',
  ...overrides,
})

describe('discoveryProgressHistoryMap', () => {
  it('returns two entries', () => {
    expect(discoveryProgressHistoryMap(item(), 'Asset')).toHaveLength(2)
  })

  it('lists the entry types in a fixed order', () => {
    expect(discoveryProgressHistoryMap(item(), 'Asset').map((e) => e.type)).toEqual([
      'assetsCount',
      'pingableAssetsCount',
    ])
  })

  it('titles the entries with their translation keys', () => {
    expect(discoveryProgressHistoryMap(item(), 'Asset').map((e) => e.title)).toEqual([
      'total_title',
      'pingable_title',
    ])
  })

  it('passes the asset/ci title through to the translator as a param', () => {
    tcSpy.mockClear()
    discoveryProgressHistoryMap(item(), 'Asset/CI')
    expect(tcSpy).toHaveBeenCalledWith('total_title', { title: 'Asset/CI' })
    expect(tcSpy).toHaveBeenCalledWith('pingable_title', { title: 'Asset/CI' })
  })

  it('reads the total, success and fail counts off the item', () => {
    const [assets] = discoveryProgressHistoryMap(item(), 'Asset')
    expect(assets.totalParamName).toBe(100)
    expect(assets.successParamName).toBe(80)
    expect(assets.failParamName).toBe(20)
  })

  it('omits a total for the pingable entry', () => {
    const [, pingable] = discoveryProgressHistoryMap(item(), 'Asset')
    expect(pingable).not.toHaveProperty('totalParamName')
    expect(pingable.successParamName).toBe(90)
    expect(pingable.failParamName).toBe(10)
  })

  it('always qualifies the assets entry', () => {
    const types = ['ip_range_network', 'domain_network', 'cloud_network', 'sccm_network']
    types.forEach((networkScanType) => {
      const [assets] = discoveryProgressHistoryMap(item({ networkScanType }), 'Asset')
      expect(assets.isQualified).toBe(true)
    })
  })

  it('qualifies the pingable entry for domain and ip range scans', () => {
    ;['domain_network', 'ip_range_network'].forEach((networkScanType) => {
      const [, pingable] = discoveryProgressHistoryMap(item({ networkScanType }), 'Asset')
      expect(pingable.isQualified).toBe(true)
    })
  })

  it('does not qualify the pingable entry for other scan types', () => {
    ;['cloud_network', 'sccm_network', 'chrome_os_network'].forEach((networkScanType) => {
      const [, pingable] = discoveryProgressHistoryMap(item({ networkScanType }), 'Asset')
      expect(pingable.isQualified).toBe(false)
    })
  })

  it('does not qualify the pingable entry when the scan type is missing', () => {
    const [, pingable] = discoveryProgressHistoryMap(item({ networkScanType: undefined }), 'Asset')
    expect(pingable.isQualified).toBe(false)
  })

  it('carries undefined counts through when the item has none', () => {
    const [assets] = discoveryProgressHistoryMap({}, 'Asset')
    expect(assets.totalParamName).toBeUndefined()
    expect(assets.successParamName).toBeUndefined()
    expect(assets.failParamName).toBeUndefined()
  })
})

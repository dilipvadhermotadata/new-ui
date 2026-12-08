import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key, params) => (params ? `${key}_${JSON.stringify(params)}` : key)),
}))

import { discoveryProgressHistoryMap } from '../../helpers/discovery-progress-history-map'

describe('discoveryProgressHistoryMap', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const makeItem = (overrides = {}) => ({
    totalAssets: 100,
    discoveredAssets: 80,
    notDiscoveredAssets: 20,
    pingableAssets: 70,
    notPingableAssets: 30,
    networkScanType: 'ip_range_network',
    ...overrides,
  })

  it('returns an array', () => {
    const result = discoveryProgressHistoryMap(makeItem(), 'Asset')
    expect(Array.isArray(result)).toBe(true)
  })

  it('returns at least 2 entries', () => {
    const result = discoveryProgressHistoryMap(makeItem(), 'Asset')
    expect(result.length).toBeGreaterThanOrEqual(2)
  })

  it('first entry is assetsCount with correct values', () => {
    const item = makeItem()
    const result = discoveryProgressHistoryMap(item, 'Asset')
    const first = result[0]
    expect(first.type).toBe('assetsCount')
    expect(first.totalParamName).toBe(item.totalAssets)
    expect(first.successParamName).toBe(item.discoveredAssets)
    expect(first.failParamName).toBe(item.notDiscoveredAssets)
    expect(first.isQualified).toBe(true)
  })

  it('pingable entry is qualified for domain_network scan type', () => {
    const result = discoveryProgressHistoryMap(makeItem({ networkScanType: 'domain_network' }), 'Asset')
    const pingable = result.find((r) => r.type === 'pingableAssetsCount')
    expect(pingable.isQualified).toBe(true)
  })

  it('pingable entry is qualified for ip_range_network scan type', () => {
    const result = discoveryProgressHistoryMap(makeItem({ networkScanType: 'ip_range_network' }), 'Asset')
    const pingable = result.find((r) => r.type === 'pingableAssetsCount')
    expect(pingable.isQualified).toBe(true)
  })

  it('pingable entry is not qualified for other scan types', () => {
    const result = discoveryProgressHistoryMap(makeItem({ networkScanType: 'cloud_network' }), 'Asset')
    const pingable = result.find((r) => r.type === 'pingableAssetsCount')
    expect(pingable.isQualified).toBe(false)
  })
})

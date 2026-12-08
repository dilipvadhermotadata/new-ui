import { describe, it, expect, vi } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

import { agentPlatformMap } from '../agent-platform-count-map'

describe('agentPlatformMap', () => {
  it('returns four entries', () => {
    expect(agentPlatformMap()).toHaveLength(4)
  })

  it('lists the platform types in a fixed order', () => {
    expect(agentPlatformMap().map((e) => e.type)).toEqual(['count', 'windows', 'mac', 'unix'])
  })

  it('titles every entry with its translation key', () => {
    expect(agentPlatformMap().map((e) => e.title)).toEqual([
      'count',
      'windows_count',
      'mac_count',
      'unix_count',
    ])
  })

  it('gives the overall count entry a total param name', () => {
    const overall = agentPlatformMap().find((e) => e.type === 'count')
    expect(overall).toEqual({
      title: 'count',
      type: 'count',
      totalParamName: 'totalCount',
      successParamName: 'successCount',
      failParamName: 'failedCount',
    })
  })

  it('omits the total param name from the per-platform entries', () => {
    agentPlatformMap()
      .filter((e) => e.type !== 'count')
      .forEach((entry) => {
        expect(entry).not.toHaveProperty('totalParamName')
      })
  })

  it('names the success and fail params per platform', () => {
    const byType = Object.fromEntries(agentPlatformMap().map((e) => [e.type, e]))
    expect(byType.windows.successParamName).toBe('windowsSuccessCount')
    expect(byType.windows.failParamName).toBe('windowsFailedCount')
    expect(byType.mac.successParamName).toBe('macSuccessCount')
    expect(byType.mac.failParamName).toBe('macFailedCount')
    expect(byType.unix.successParamName).toBe('unixSuccessCount')
    expect(byType.unix.failParamName).toBe('unixFailedCount')
  })

  it('returns a fresh array on each call so callers cannot share mutations', () => {
    const first = agentPlatformMap()
    const second = agentPlatformMap()
    expect(first).not.toBe(second)
    first[0].title = 'mutated'
    expect(second[0].title).toBe('count')
  })
})

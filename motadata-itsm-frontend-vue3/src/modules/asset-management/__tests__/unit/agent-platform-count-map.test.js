import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import { agentPlatformMap } from '../../helpers/agent-platform-count-map'

describe('agentPlatformMap', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns an array', () => {
    expect(Array.isArray(agentPlatformMap())).toBe(true)
  })

  it('returns 4 platform entries', () => {
    expect(agentPlatformMap().length).toBe(4)
  })

  it('first entry is count/total with all three param names', () => {
    const first = agentPlatformMap()[0]
    expect(first.type).toBe('count')
    expect(first).toHaveProperty('totalParamName')
    expect(first).toHaveProperty('successParamName')
    expect(first).toHaveProperty('failParamName')
  })

  it('includes windows, mac, and unix types', () => {
    const map = agentPlatformMap()
    const types = map.map((m) => m.type)
    expect(types).toContain('windows')
    expect(types).toContain('mac')
    expect(types).toContain('unix')
  })

  it('each entry has successParamName and failParamName', () => {
    agentPlatformMap().forEach((entry) => {
      expect(entry).toHaveProperty('successParamName')
      expect(entry).toHaveProperty('failParamName')
    })
  })

  it('each entry has a title', () => {
    agentPlatformMap().forEach((entry) => {
      expect(entry).toHaveProperty('title')
    })
  })
})

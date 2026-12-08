import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import { agentViewTypeOptions } from '../agent-view-type'

describe('agent-view-type', () => {
  it('returns 2 options', () => {
    expect(agentViewTypeOptions()).toHaveLength(2)
  })

  it('contains agent and poller keys', () => {
    const keys = agentViewTypeOptions().map((o) => o.key)
    expect(keys).toEqual(['agent', 'poller'])
  })
})

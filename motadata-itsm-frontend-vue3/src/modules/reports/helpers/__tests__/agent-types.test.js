import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import { agentTypeOptions } from '../agent-types'

describe('agent-types', () => {
  it('returns 3 options', () => {
    expect(agentTypeOptions()).toHaveLength(3)
  })

  it('contains expected keys', () => {
    const keys = agentTypeOptions().map((o) => o.key)
    expect(keys).toEqual(['discovery_agent', 'mobile_agent', 'end_point_scope_agent'])
  })
})

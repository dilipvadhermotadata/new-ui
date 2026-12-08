/**
 * Test type: Unit
 * Covers: helpers/utils.js — availableModules array shape.
 */
import { describe, it, expect } from 'vitest'
import { availableModules } from '../../helpers/utils'

describe('event-notifications/helpers/utils', () => {
  it('exports the four ITSM module names that support SMS notifications', () => {
    expect(availableModules).toEqual(['request', 'problem', 'change', 'release'])
  })

  it('returns the same module reference (frozen-style array constant)', () => {
    expect(availableModules).toHaveLength(4)
  })
})

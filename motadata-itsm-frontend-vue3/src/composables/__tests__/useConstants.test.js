import { describe, it, expect } from 'vitest'
import { useConstants } from '@composables/useConstants'

describe('useConstants', () => {
  it('returns a defined constants object', () => {
    const constants = useConstants()
    expect(constants).toBeDefined()
    expect(typeof constants).toBe('object')
  })

  it('returns the same object on multiple calls', () => {
    const a = useConstants()
    const b = useConstants()
    expect(a).toBe(b)
  })
})

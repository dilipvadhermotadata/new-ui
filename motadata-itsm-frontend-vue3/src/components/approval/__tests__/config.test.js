import { describe, it, expect } from 'vitest'
import config from '../config'

describe('approval config', () => {
  it('exports an object', () => {
    expect(config).toBeDefined()
    expect(typeof config).toBe('object')
  })

  it('has MAX_LEVEL set to 10', () => {
    expect(config.MAX_LEVEL).toBe(10)
  })
})

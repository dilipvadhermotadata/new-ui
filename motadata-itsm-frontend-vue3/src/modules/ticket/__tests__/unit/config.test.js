import { describe, it, expect } from 'vitest'
import config from '../../config.js'

describe('ticket config', () => {
  it('exports an object with required keys', () => {
    expect(config).toBeDefined()
    expect(typeof config).toBe('object')
  })

  it('has name set to "ticket"', () => {
    expect(config.name).toBe('ticket')
  })

  it('has translationKey set to "ticket-module"', () => {
    expect(config.translationKey).toBe('ticket-module')
  })

  it('has routePrefix set to "t"', () => {
    expect(config.routePrefix).toBe('t')
  })

  it('has routeNamePrefix set to "ticket"', () => {
    expect(config.routeNamePrefix).toBe('ticket')
  })

  it('has exactly 4 keys', () => {
    expect(Object.keys(config)).toHaveLength(4)
  })
})

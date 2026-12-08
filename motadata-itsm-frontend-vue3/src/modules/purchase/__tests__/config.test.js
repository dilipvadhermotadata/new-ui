import { describe, it, expect } from 'vitest'
import config from '../config'

describe('Purchase Config', () => {
  it('exports required keys', () => {
    expect(config).toHaveProperty('name')
    expect(config).toHaveProperty('translationKey')
    expect(config).toHaveProperty('routePrefix')
    expect(config).toHaveProperty('routeNamePrefix')
    expect(config).toHaveProperty('directRoutesAvailable')
  })

  it('has correct module name', () => {
    expect(config.name).toBe('purchase')
    expect(config.translationKey).toBe('purchase-module')
    expect(config.routePrefix).toBe('purchase')
    expect(config.routeNamePrefix).toBe('purchase')
  })

  it('has directRoutesAvailable enabled', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })
})

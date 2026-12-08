import { describe, it, expect } from 'vitest'
import config from '../config'

describe('new-setup config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('product-setup')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('setup')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('product-setup-module')
  })

  it('has correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('product-setup')
  })

  it('has directRoutesAvailable set to true', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })

  it('exports all required keys', () => {
    expect(Object.keys(config)).toEqual(
      expect.arrayContaining([
        'name',
        'routePrefix',
        'translationKey',
        'routeNamePrefix',
        'directRoutesAvailable',
      ])
    )
  })
})

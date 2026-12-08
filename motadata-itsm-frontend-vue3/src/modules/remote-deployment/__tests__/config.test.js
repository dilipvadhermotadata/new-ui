import { describe, it, expect } from 'vitest'
import config from '../config.js'

describe('remote-deployment/config', () => {
  it('declares the module identity keys', () => {
    expect(config.name).toBe('remote-deployment')
    expect(config.translationKey).toBe('remote-deployment-module')
    expect(config.routePrefix).toBe('remote-deployment')
    expect(config.routeNamePrefix).toBe('remote-deployment')
  })

  it('has directRoutesAvailable: true', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })

  it('exposes only the documented keys', () => {
    expect(Object.keys(config).sort()).toEqual(
      [
        'directRoutesAvailable',
        'name',
        'routeNamePrefix',
        'routePrefix',
        'translationKey',
      ].sort()
    )
  })
})

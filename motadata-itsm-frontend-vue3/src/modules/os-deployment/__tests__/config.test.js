import { describe, it, expect } from 'vitest'
import config from '../config.js'

describe('os-deployment config', () => {
  it('exports an object', () => {
    expect(config).toBeTypeOf('object')
    expect(config).not.toBeNull()
  })

  it('has name = "os-deployment"', () => {
    expect(config.name).toBe('os-deployment')
  })

  it('has translationKey = "os-deployment-module"', () => {
    expect(config.translationKey).toBe('os-deployment-module')
  })

  it('has routePrefix = "os-deployment"', () => {
    expect(config.routePrefix).toBe('os-deployment')
  })

  it('has routeNamePrefix = "os-deployment"', () => {
    expect(config.routeNamePrefix).toBe('os-deployment')
  })

  it('has directRoutesAvailable = false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('has the exact expected key set', () => {
    expect(Object.keys(config).sort()).toEqual(
      ['name', 'translationKey', 'routePrefix', 'routeNamePrefix', 'directRoutesAvailable'].sort()
    )
  })

  it('has string types for name/translationKey/routePrefix/routeNamePrefix', () => {
    expect(typeof config.name).toBe('string')
    expect(typeof config.translationKey).toBe('string')
    expect(typeof config.routePrefix).toBe('string')
    expect(typeof config.routeNamePrefix).toBe('string')
  })

  it('has boolean type for directRoutesAvailable', () => {
    expect(typeof config.directRoutesAvailable).toBe('boolean')
  })
})

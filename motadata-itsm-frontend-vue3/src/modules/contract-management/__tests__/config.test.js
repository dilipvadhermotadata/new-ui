import { describe, it, expect } from 'vitest'
import config from '../config'

describe('contract-management config', () => {
  it('has name contract-management', () => {
    expect(config.name).toBe('contract-management')
  })

  it('has translationKey contract-management-module', () => {
    expect(config.translationKey).toBe('contract-management-module')
  })

  it('has routePrefix contract-management', () => {
    expect(config.routePrefix).toBe('contract-management')
  })

  it('has routeNamePrefix admin.contract-management', () => {
    expect(config.routeNamePrefix).toBe('admin.contract-management')
  })

  it('has directRoutesAvailable false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('exports exactly 5 known keys', () => {
    expect(Object.keys(config)).toEqual([
      'name',
      'translationKey',
      'routePrefix',
      'routeNamePrefix',
      'directRoutesAvailable',
    ])
  })
})

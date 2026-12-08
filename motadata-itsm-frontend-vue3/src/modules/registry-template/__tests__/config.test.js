import { describe, it, expect } from 'vitest'
import config from '../config'

describe('registry-template config', () => {
  it('exports name "registry-template"', () => {
    expect(config.name).toBe('registry-template')
  })

  it('has translationKey "registry-template-module"', () => {
    expect(config.translationKey).toBe('registry-template-module')
  })

  it('has routePrefix "registry-template"', () => {
    expect(config.routePrefix).toBe('registry-template')
  })

  it('has routeNamePrefix "admin.registry-template" (admin-mounted)', () => {
    expect(config.routeNamePrefix).toBe('admin.registry-template')
  })

  it('has directRoutesAvailable false (admin-only mounting)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('contains exactly the expected keys', () => {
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

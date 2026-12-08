import { describe, it, expect } from 'vitest'
import config from '../config'

describe('serviceops-setup config', () => {
  it('exports name "serviceops-setup"', () => {
    expect(config.name).toBe('serviceops-setup')
  })

  it('has routeNamePrefix "serviceops-setup"', () => {
    expect(config.routeNamePrefix).toBe('serviceops-setup')
  })

  it('has baseUrl "/serviceops-setup"', () => {
    expect(config.baseUrl).toBe('/serviceops-setup')
  })

  it('contains exactly the expected keys', () => {
    expect(Object.keys(config).sort()).toEqual(['baseUrl', 'name', 'routeNamePrefix'].sort())
  })
})

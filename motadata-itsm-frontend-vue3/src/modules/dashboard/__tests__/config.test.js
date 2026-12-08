import { describe, it, expect } from 'vitest'
import config from '../config'

describe('dashboard config', () => {
  it('has required fields', () => {
    expect(config).toHaveProperty('name')
    expect(config).toHaveProperty('translationKey')
    expect(config).toHaveProperty('routePrefix')
    expect(config).toHaveProperty('routeNamePrefix')
  })

  it('name is dashboard', () => {
    expect(config.name).toBe('dashboard')
  })

  it('routePrefix is dashboard', () => {
    expect(config.routePrefix).toBe('dashboard')
  })

  it('directRoutesAvailable is true', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })
})

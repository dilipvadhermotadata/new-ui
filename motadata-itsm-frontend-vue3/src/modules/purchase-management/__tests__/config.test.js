import { describe, it, expect } from 'vitest'
import config from '../config'

describe('purchase-management/config.js', () => {
  it('exports an object with all required keys', () => {
    expect(config).toMatchObject({
      name: expect.any(String),
      translationKey: expect.any(String),
      routePrefix: expect.any(String),
      routeNamePrefix: expect.any(String),
      directRoutesAvailable: expect.any(Boolean),
    })
  })

  it('name is "purchase-management"', () => {
    expect(config.name).toBe('purchase-management')
  })

  it('routeNamePrefix is "admin.purchase-management"', () => {
    expect(config.routeNamePrefix).toBe('admin.purchase-management')
  })

  it('routePrefix matches name', () => {
    expect(config.routePrefix).toBe('purchase-management')
  })

  it('directRoutesAvailable is false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})

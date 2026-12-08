import { describe, it, expect } from 'vitest'
import config from '../config'

describe('request-management/config.js', () => {
  it('exports an object with all required keys', () => {
    expect(config).toMatchObject({
      name: expect.any(String),
      translationKey: expect.any(String),
      routePrefix: expect.any(String),
      routeNamePrefix: expect.any(String),
      directRoutesAvailable: expect.any(Boolean),
    })
  })

  it('name is "request-management"', () => {
    expect(config.name).toBe('request-management')
  })

  it('routeNamePrefix is "admin.request-management"', () => {
    expect(config.routeNamePrefix).toBe('admin.request-management')
  })

  it('routePrefix matches name', () => {
    expect(config.routePrefix).toBe('request-management')
  })

  it('directRoutesAvailable is false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})

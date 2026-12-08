import { describe, it, expect } from 'vitest'
import config from '../config'

describe('release-management/config.js', () => {
  it('exports an object with all required keys', () => {
    expect(config).toMatchObject({
      name: expect.any(String),
      translationKey: expect.any(String),
      routePrefix: expect.any(String),
      routeNamePrefix: expect.any(String),
      directRoutesAvailable: expect.any(Boolean),
    })
  })

  it('name is "release-management"', () => {
    expect(config.name).toBe('release-management')
  })

  it('routeNamePrefix is "admin.release-management"', () => {
    expect(config.routeNamePrefix).toBe('admin.release-management')
  })

  it('routePrefix matches name', () => {
    expect(config.routePrefix).toBe('release-management')
  })

  it('directRoutesAvailable is false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})

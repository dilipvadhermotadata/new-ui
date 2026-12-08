import { describe, it, expect } from 'vitest'
import config from '../config'

describe('template/config.js', () => {
  it('exports an object with all required keys', () => {
    expect(config).toMatchObject({
      name: expect.any(String),
      translationKey: expect.any(String),
      routePrefix: expect.any(String),
      routeNamePrefix: expect.any(String),
      directRoutesAvailable: expect.any(Boolean),
    })
  })

  it('name is "templates"', () => {
    expect(config.name).toBe('templates')
  })

  it('routeNamePrefix is "admin.templates"', () => {
    expect(config.routeNamePrefix).toBe('admin.templates')
  })

  it('routePrefix is "templates"', () => {
    expect(config.routePrefix).toBe('templates')
  })

  it('directRoutesAvailable is false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})

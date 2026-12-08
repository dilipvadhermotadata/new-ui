import { describe, it, expect } from 'vitest'
import config from '../config'

describe('print-template/config.js', () => {
  it('exports an object with all required keys', () => {
    expect(config).toMatchObject({
      name: expect.any(String),
      translationKey: expect.any(String),
      routePrefix: expect.any(String),
      routeNamePrefix: expect.any(String),
      directRoutesAvailable: expect.any(Boolean),
    })
  })

  it('name is "print-template"', () => {
    expect(config.name).toBe('print-template')
  })

  it('routeNamePrefix is "admin.print-template"', () => {
    expect(config.routeNamePrefix).toBe('admin.print-template')
  })

  it('directRoutesAvailable is false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('routePrefix matches name', () => {
    expect(config.routePrefix).toBe('print-template')
  })
})

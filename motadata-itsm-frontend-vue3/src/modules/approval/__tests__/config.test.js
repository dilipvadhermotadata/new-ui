import { describe, it, expect } from 'vitest'
import config from '../config'

describe('approval module config', () => {
  it('has the expected shape', () => {
    expect(config).toEqual({
      name: 'approval',
      translationKey: 'approval-module',
      routePrefix: 'approval-workflow',
      routeNamePrefix: 'admin.approval',
      directRoutesAvailable: false,
    })
  })

  it('name is "approval"', () => {
    expect(config.name).toBe('approval')
  })

  it('routeNamePrefix is admin-namespaced', () => {
    expect(config.routeNamePrefix).toMatch(/^admin\./)
  })

  it('directRoutesAvailable is false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})

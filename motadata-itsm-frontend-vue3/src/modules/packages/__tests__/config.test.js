import { describe, it, expect } from 'vitest'
import config from '../config'

describe('packages/config', () => {
  it('has the expected shape', () => {
    expect(config).toEqual({
      name: 'packages',
      translationKey: 'packages-module',
      routePrefix: 'packages',
      routeNamePrefix: 'admin.packages',
      directRoutesAvailable: false,
    })
  })

  it('has directRoutesAvailable disabled', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})

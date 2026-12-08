import { describe, it, expect } from 'vitest'
import config from '../config'

describe('support-console/config', () => {
  it('exposes the canonical module name', () => {
    expect(config.name).toBe('support-console')
  })

  it('mounts under the support-console route prefix', () => {
    expect(config.routePrefix).toBe('support-console')
  })

  it('namespaces routes under admin.support-console', () => {
    expect(config.routeNamePrefix).toBe('admin.support-console')
  })

  it('declares the support-console-module translation key', () => {
    expect(config.translationKey).toBe('support-console-module')
  })

  it('disables direct routes (rendered through container)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})

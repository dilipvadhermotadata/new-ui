import { describe, it, expect } from 'vitest'
import config from '../config'

describe('ai-studio/config', () => {
  it('exposes the canonical module name', () => {
    expect(config.name).toBe('ai-studio')
  })

  it('mounts under the ai-studio route prefix', () => {
    expect(config.routePrefix).toBe('ai-studio')
  })

  it('namespaces routes under admin.ai-studio', () => {
    expect(config.routeNamePrefix).toBe('admin.ai-studio')
  })

  it('shares the ai-management translation key', () => {
    expect(config.translationKey).toBe('ai-management-module')
  })

  it('disables direct routes (rendered through container)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})

import { describe, it, expect } from 'vitest'
import config from '../config'

describe('ai-knowledge/config', () => {
  it('exposes the canonical module name', () => {
    expect(config.name).toBe('ai-knowledge')
  })

  it('mounts under the knowledge route prefix', () => {
    expect(config.routePrefix).toBe('knowledge')
  })

  it('namespaces routes under admin.knowledge', () => {
    expect(config.routeNamePrefix).toBe('admin.knowledge')
  })

  it('shares the ai-management translation key', () => {
    expect(config.translationKey).toBe('ai-management-module')
  })

  it('disables direct routes (rendered through container)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})

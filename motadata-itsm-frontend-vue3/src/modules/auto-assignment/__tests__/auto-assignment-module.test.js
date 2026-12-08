import { describe, it, expect, vi } from 'vitest'

const mockRoutes = vi.hoisted(() => [
  { path: 'auto-assignment', children: [] },
])

vi.mock('../auto-assignment-routes', () => ({
  default: mockRoutes,
}))

vi.mock('../config', () => ({
  default: {
    name: 'auto-assignment',
    translationKey: 'auto-assignment-module',
    routePrefix: 'auto-assignment',
    routeNamePrefix: 'admin.auto-assignment',
    directRoutesAvailable: false,
  },
}))

vi.mock('../../baseModules', () => ({
  default: class BaseModule {
    constructor(name, config = {}) {
      this.name = name
      this.config = config
      this.routes = config.routes || []
      this.translationKey = config.translationKey || name
    }
    getName() {
      return this.name
    }
    getConfig() {
      return this.config
    }
    getRoutes() {
      if (this.config.directRoutesAvailable === false) return []
      return this.routes
    }
  },
}))

import AutoAssignmentModule from '../auto-assignment'

describe('AutoAssignmentModule', () => {
  it('instantiates without throwing', () => {
    expect(() => new AutoAssignmentModule()).not.toThrow()
  })

  it('passes name "auto-assignment" to BaseModule', () => {
    const mod = new AutoAssignmentModule()
    expect(mod.getName()).toBe('auto-assignment')
  })

  it('passes the full config to BaseModule', () => {
    const mod = new AutoAssignmentModule()
    const cfg = mod.getConfig()
    expect(cfg.name).toBe('auto-assignment')
    expect(cfg.translationKey).toBe('auto-assignment-module')
    expect(cfg.routePrefix).toBe('auto-assignment')
    expect(cfg.routeNamePrefix).toBe('admin.auto-assignment')
    expect(cfg.directRoutesAvailable).toBe(false)
  })

  it('overrides this.routes with imported routes after super()', () => {
    const mod = new AutoAssignmentModule()
    expect(mod.routes).toBe(mockRoutes)
  })

  it('getRoutes returns [] because directRoutesAvailable is false', () => {
    const mod = new AutoAssignmentModule()
    expect(mod.getRoutes()).toEqual([])
  })
})

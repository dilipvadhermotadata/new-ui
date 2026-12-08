import { describe, it, expect, vi } from 'vitest'

const mockRoutes = vi.hoisted(() => [
  { path: 'project-management', children: [] },
])

vi.mock('../project-management-routes', () => ({
  default: mockRoutes,
}))

vi.mock('../config', () => ({
  default: {
    name: 'project-management',
    translationKey: 'project-management-module',
    routePrefix: 'project-management',
    routeNamePrefix: 'admin.project-management',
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

import ProjectManagementModule from '../project-management'

describe('ProjectManagementModule', () => {
  it('instantiates without throwing', () => {
    expect(() => new ProjectManagementModule()).not.toThrow()
  })

  it('passes name "project-management" to BaseModule', () => {
    const mod = new ProjectManagementModule()
    expect(mod.getName()).toBe('project-management')
  })

  it('passes the full config to BaseModule', () => {
    const mod = new ProjectManagementModule()
    const cfg = mod.getConfig()
    expect(cfg.name).toBe('project-management')
    expect(cfg.translationKey).toBe('project-management-module')
    expect(cfg.routePrefix).toBe('project-management')
    expect(cfg.routeNamePrefix).toBe('admin.project-management')
    expect(cfg.directRoutesAvailable).toBe(false)
  })

  it('overrides this.routes with imported routes after super()', () => {
    const mod = new ProjectManagementModule()
    expect(mod.routes).toBe(mockRoutes)
  })

  it('getRoutes returns [] because directRoutesAvailable is false', () => {
    const mod = new ProjectManagementModule()
    expect(mod.getRoutes()).toEqual([])
  })
})

import { describe, it, expect, vi } from 'vitest'

const mockRoutes = vi.hoisted(() => [{ path: '/approval-workflow', children: [] }])

vi.mock('../approval-routes', () => ({
  default: mockRoutes,
}))

vi.mock('../config', () => ({
  default: {
    name: 'approval',
    translationKey: 'approval-module',
    routePrefix: 'approval-workflow',
    routeNamePrefix: 'admin.approval',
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
    getName() { return this.name }
    getConfig() { return this.config }
    getTranslationKey() { return this.translationKey }
    getRoutePrefix() { return this.config.routePrefix }
    getRouteNamePrefix() { return this.config.routeNamePrefix }
    getRoutes() {
      if (this.config.directRoutesAvailable === false) return []
      return this.routes
    }
    getRoute(routeName, routeArgs = {}) {
      return {
        name: `${this.getRouteNamePrefix()}${routeName ? `.${routeName}` : ''}`,
        ...routeArgs,
      }
    }
  },
}))

import ApprovalModule from '../approval.js'

describe('ApprovalModule', () => {
  it('instantiates without throwing', () => {
    expect(() => new ApprovalModule()).not.toThrow()
  })

  it('passes name "approval" to BaseModule', () => {
    expect(new ApprovalModule().getName()).toBe('approval')
  })

  it('passes the full config to BaseModule', () => {
    const mod = new ApprovalModule()
    const cfg = mod.getConfig()
    expect(cfg.name).toBe('approval')
    expect(cfg.translationKey).toBe('approval-module')
    expect(cfg.routePrefix).toBe('approval-workflow')
    expect(cfg.routeNamePrefix).toBe('admin.approval')
    expect(cfg.directRoutesAvailable).toBe(false)
  })

  it('sets translationKey from config', () => {
    expect(new ApprovalModule().getTranslationKey()).toBe('approval-module')
  })

  it('overrides this.routes with imported routes', () => {
    expect(new ApprovalModule().routes).toBe(mockRoutes)
  })

  it('getRoutes returns empty array (directRoutesAvailable: false)', () => {
    expect(new ApprovalModule().getRoutes()).toEqual([])
  })

  it('getRoute builds named route with admin.approval prefix', () => {
    expect(new ApprovalModule().getRoute('list')).toEqual({ name: 'admin.approval.list' })
  })

  it('getRoute without args returns bare routeNamePrefix', () => {
    expect(new ApprovalModule().getRoute()).toEqual({ name: 'admin.approval' })
  })

  it('getRoutePrefix returns "approval-workflow"', () => {
    expect(new ApprovalModule().getRoutePrefix()).toBe('approval-workflow')
  })

  it('getRouteNamePrefix returns "admin.approval"', () => {
    expect(new ApprovalModule().getRouteNamePrefix()).toBe('admin.approval')
  })
})

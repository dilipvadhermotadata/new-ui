import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../dashboard-routes.js', () => ({
  default: [
    {
      path: '/dashboard',
      component: () => Promise.resolve({ template: '<div />' }),
      meta: { moduleName: 'dashboard' },
      children: [],
    },
  ],
}))

import DashboardModule from '../dashboard.js'

describe('DashboardModule', () => {
  let moduleInstance

  beforeEach(() => {
    moduleInstance = new DashboardModule()
  })

  it('is instantiable', () => {
    expect(moduleInstance).toBeDefined()
  })

  it('has name "dashboard"', () => {
    expect(moduleInstance.getName()).toBe('dashboard')
  })

  it('has config matching dashboard config', () => {
    const config = moduleInstance.getConfig()
    expect(config.name).toBe('dashboard')
    expect(config.translationKey).toBe('dashboard-module')
    expect(config.routePrefix).toBe('dashboard')
    expect(config.routeNamePrefix).toBe('dashboard')
  })

  it('returns translation key from config', () => {
    expect(moduleInstance.getTranslationKey()).toBe('dashboard-module')
  })

  it('returns routePrefix from config', () => {
    expect(moduleInstance.getRoutePrefix()).toBe('dashboard')
  })

  it('returns routeNamePrefix from config', () => {
    expect(moduleInstance.getRouteNamePrefix()).toBe('dashboard')
  })

  it('directRoutesAvailable is true — getRoutes returns routes array', () => {
    const routes = moduleInstance.getRoutes()
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
    expect(routes[0].path).toBe('/dashboard')
  })

  it('getRoute builds named route without suffix', () => {
    const route = moduleInstance.getRoute()
    expect(route).toEqual({ name: 'dashboard' })
  })

  it('getRoute builds named route with suffix', () => {
    const route = moduleInstance.getRoute('edit')
    expect(route).toEqual({ name: 'dashboard.edit' })
  })

  it('getRoute includes additional routeArgs', () => {
    const route = moduleInstance.getRoute('edit', { params: { id: 3 } })
    expect(route).toEqual({ name: 'dashboard.edit', params: { id: 3 } })
  })

  it('getDependentTranslationKeys returns undefined (not configured)', () => {
    expect(moduleInstance.getDependentTranslationKeys()).toBeUndefined()
  })

  it('isMergeDependentTranslationKeys returns undefined (not configured)', () => {
    expect(moduleInstance.isMergeDependentTranslationKeys()).toBeUndefined()
  })
})

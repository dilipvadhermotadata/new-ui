import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../my-approval-routes', () => ({
  default: [
    {
      path: '/my-approval',
      component: () => Promise.resolve({ template: '<div />' }),
      meta: { moduleName: 'my-approval' },
      children: [],
    },
  ],
}))

import MyApprovalModule from '../my-approval.js'

describe('MyApprovalModule', () => {
  let moduleInstance

  beforeEach(() => {
    moduleInstance = new MyApprovalModule()
  })

  it('is instantiable', () => {
    expect(moduleInstance).toBeDefined()
  })

  it('has name "my-approval"', () => {
    expect(moduleInstance.getName()).toBe('my-approval')
  })

  it('has config matching my-approval config', () => {
    const config = moduleInstance.getConfig()
    expect(config.name).toBe('my-approval')
    expect(config.translationKey).toBe('my-approval-module')
    expect(config.routePrefix).toBe('my-approval')
    expect(config.routeNamePrefix).toBe('my-approval')
  })

  it('returns translation key from config', () => {
    expect(moduleInstance.getTranslationKey()).toBe('my-approval-module')
  })

  it('returns routePrefix from config', () => {
    expect(moduleInstance.getRoutePrefix()).toBe('my-approval')
  })

  it('returns routeNamePrefix from config', () => {
    expect(moduleInstance.getRouteNamePrefix()).toBe('my-approval')
  })

  it('has routes set from my-approval-routes', () => {
    const routes = moduleInstance.getRoutes()
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
    expect(routes[0].path).toBe('/my-approval')
  })

  it('getRoute builds named route without suffix', () => {
    const route = moduleInstance.getRoute()
    expect(route).toEqual({ name: 'my-approval' })
  })

  it('getRoute builds named route with suffix', () => {
    const route = moduleInstance.getRoute('view')
    expect(route).toEqual({ name: 'my-approval.view' })
  })

  it('getRoute includes additional routeArgs', () => {
    const route = moduleInstance.getRoute('view', { params: { id: 5 } })
    expect(route).toEqual({ name: 'my-approval.view', params: { id: 5 } })
  })

  it('getDependentTranslationKeys returns asset-module for mirrored asset tabs', () => {
    expect(moduleInstance.getDependentTranslationKeys()).toEqual(['asset-module'])
  })

  it('isMergeDependentTranslationKeys is true so asset labels fold into this namespace', () => {
    expect(moduleInstance.isMergeDependentTranslationKeys()).toBe(true)
  })
})

/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for service-catalog-routes.js
 */
import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'ServiceCatalogMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'ServiceCatalogList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'ServiceCatalogCreate', template: '<div />' } }))
vi.mock('../views/request-service.vue', () => ({ default: { name: 'RequestService', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'ServiceCatalogEdit', template: '<div />' } }))
vi.mock('../views/create-workflow.vue', () => ({ default: { name: 'CreateWorkflow', template: '<div />' } }))
vi.mock('../views/create-sla.vue', () => ({ default: { name: 'CreateSla', template: '<div />' } }))
vi.mock('../views/create-approval.vue', () => ({ default: { name: 'CreateApproval', template: '<div />' } }))
vi.mock('../views/create-scenario.vue', () => ({ default: { name: 'CreateScenario', template: '<div />' } }))
vi.mock('../views/create-request-model.vue', () => ({ default: { name: 'CreateRequestModel', template: '<div />' } }))
vi.mock('../views/create-print-template.vue', () => ({ default: { name: 'CreatePrintTemplate', template: '<div />' } }))

import routes from '@modules/service-catalog/service-catalog-routes'

describe('Service Catalog Routes', () => {
  const parentRoute = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path', () => {
    expect(parentRoute.path).toBe('/service-catalog')
  })

  it('parent route has moduleName and breadcrumbKey in meta', () => {
    expect(parentRoute.meta).toEqual({
      moduleName: 'service-catalog',
      breadcrumbKey: 'service_catalog',
    })
  })

  it('parent route has lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('defines eleven child routes', () => {
    expect(parentRoute.children).toHaveLength(11)
  })

  it('contains expected core child route names', () => {
    const names = parentRoute.children.map((r) => r.name)
    expect(names).toEqual(
      expect.arrayContaining([
        'service-catalog',
        'service-catalog.create',
        'service-catalog.request',
        'service-catalog.request-service',
        'service-catalog.edit',
        'service-catalog.create-workflow',
        'service-catalog.create-sla',
        'service-catalog.create-approval',
        'service-catalog.create-scenario',
        'service-catalog.create-request-model',
        'service-catalog.create-print-template',
      ])
    )
  })

  it('list/edit/request-service routes have correct paths', () => {
    const findByName = (n) => parentRoute.children.find((r) => r.name === n)
    expect(findByName('service-catalog').path).toBe('')
    expect(findByName('service-catalog.create').path).toBe('create')
    expect(findByName('service-catalog.request').path).toBe('request-service')
    expect(findByName('service-catalog.request-service').path).toBe('request-service/:id')
    expect(findByName('service-catalog.edit').path).toBe(':id')
  })

  it('all child route names are unique', () => {
    const names = parentRoute.children.map((r) => r.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it('all child routes have lazy-loaded components', () => {
    expect(parentRoute.children.every((r) => typeof r.component === 'function')).toBe(true)
  })
})

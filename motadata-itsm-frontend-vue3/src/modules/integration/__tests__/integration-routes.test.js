import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'IntegrationMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'IntegrationList', template: '<div />' } }))

import routes from '../integration-routes'

describe('integration routes', () => {
  const parent = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent path has no leading slash', () => {
    expect(parent.path).not.toMatch(/^\//)
    expect(parent.path).toBe('integration')
  })

  it('parent has moduleName in meta', () => {
    expect(parent.meta.moduleName).toBe('integration')
  })

  it('parent has breadcrumbKey in meta', () => {
    expect(parent.meta.breadcrumbKey).toBeDefined()
  })

  it('parent component is lazy-loaded', () => {
    expect(typeof parent.component).toBe('function')
  })

  it('has one child route', () => {
    expect(parent.children).toHaveLength(1)
  })

  it('child route has correct name', () => {
    expect(parent.children[0].name).toBe('admin.integration')
  })

  it('child component is lazy-loaded', () => {
    expect(typeof parent.children[0].component).toBe('function')
  })

  it('child has breadcrumbKey in meta', () => {
    expect(parent.children[0].meta.breadcrumbKey).toBeDefined()
  })
})

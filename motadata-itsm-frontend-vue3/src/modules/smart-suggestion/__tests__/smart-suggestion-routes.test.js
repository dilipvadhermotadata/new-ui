import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views to prevent EnvironmentTeardownError
vi.mock('../views/list.vue', () => ({
  default: { name: 'SmartSuggestionList', template: '<div />' },
}))
vi.mock('../views/main.vue', () => ({
  default: { name: 'SmartSuggestionMain', template: '<div />' },
}))

import routes from '../smart-suggestion-routes'

describe('smart-suggestion routes', () => {
  const parentRoute = routes[0]

  it('exports an array', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  it('parent route has correct path (no leading /)', () => {
    expect(parentRoute.path).toBe('smart-suggestions')
    expect(parentRoute.path).not.toMatch(/^\//)
  })

  it('parent route meta has moduleName', () => {
    expect(parentRoute.meta.moduleName).toBe('smart-suggestions')
  })

  it('parent route meta has breadcrumbKey', () => {
    expect(parentRoute.meta.breadcrumbKey).toBe('ai')
  })

  it('parent route has lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('has children routes', () => {
    expect(Array.isArray(parentRoute.children)).toBe(true)
    expect(parentRoute.children.length).toBeGreaterThan(0)
  })

  it('list child route has empty path (index route)', () => {
    const listRoute = parentRoute.children[0]
    expect(listRoute.path).toBe('')
  })

  it('list child route has correct name', () => {
    const listRoute = parentRoute.children[0]
    expect(listRoute.name).toBe('admin.smart-suggestions')
  })

  it('list child route meta has breadcrumbKey', () => {
    const listRoute = parentRoute.children[0]
    expect(listRoute.meta.breadcrumbKey).toBe('smart_suggestions')
  })

  it('list child route has lazy-loaded component', () => {
    const listRoute = parentRoute.children[0]
    expect(typeof listRoute.component).toBe('function')
  })
})

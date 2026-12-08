import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'CustomRulesMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'CustomRulesList', template: '<div />' } }))

import routes from '../custom-rules-routes'
import config from '../config'

describe('custom-rules-routes', () => {
  it('exports an array with exactly one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  describe('parent route', () => {
    const parent = routes[0]

    it('uses the config.routePrefix as path (no leading slash)', () => {
      expect(parent.path).toBe('custom-rules')
    })

    it('lazy-loads main.vue', () => {
      expect(typeof parent.component).toBe('function')
    })

    it('declares moduleName and breadcrumbKey (both set to module name) in meta', () => {
      expect(parent.meta.moduleName).toBe('custom-rules')
      expect(parent.meta.breadcrumbKey).toBe('custom-rules')
    })

    it('exposes a titleFn that joins translated query.type with "management"', () => {
      const titleFn = parent.meta.titleFn
      expect(typeof titleFn).toBe('function')
      const t = (key) => `T:${key}`
      const result = titleFn({ query: { type: 'request' } }, t)
      expect(result).toBe('T:request T:management')
    })

    it('has exactly 1 child', () => {
      expect(Array.isArray(parent.children)).toBe(true)
      expect(parent.children).toHaveLength(1)
    })
  })

  describe('list (default) child route', () => {
    const child = routes[0].children[0]

    it('uses an empty path so it matches the parent', () => {
      expect(child.path).toBe('')
    })

    it('uses routeNamePrefix as its name', () => {
      expect(child.name).toBe(config.routeNamePrefix)
      expect(child.name).toBe('custom-rules')
    })

    it('lazy-loads list.vue', () => {
      expect(typeof child.component).toBe('function')
    })

    it('declares custom_rules breadcrumb key', () => {
      expect(child.meta).toEqual({ breadcrumbKey: 'custom_rules' })
    })
  })
})

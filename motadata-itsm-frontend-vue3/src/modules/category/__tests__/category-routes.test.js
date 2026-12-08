/**
 * Test type: Unit (route config + guard)
 * Covers: parent route shape, beforeEnter guard for allowed `?type` values,
 * dynamic titleFn meta, lazy children.
 */
import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'CategoryMain', template: '<div />' } }))
vi.mock('../views/category-list.vue', () => ({ default: { name: 'CategoryList', template: '<div />' } }))

import routes from '@modules/category/category-routes'

describe('Category Routes', () => {
  const parent = routes[0]

  it('exports a single parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent path uses configured prefix (no leading slash)', () => {
    expect(parent.path).toBe('category')
  })

  it('parent uses lazy-loaded component', () => {
    expect(typeof parent.component).toBe('function')
  })

  it('parent meta carries moduleName and breadcrumbKey "category"', () => {
    expect(parent.meta.moduleName).toBe('category')
    expect(parent.meta.breadcrumbKey).toBe('category')
  })

  describe('titleFn', () => {
    it('uses route.query.type when present', () => {
      const translator = (k) => `T(${k})`
      const title = parent.meta.titleFn(
        { query: { type: 'request' } },
        translator
      )
      expect(title).toBe('T(request) T(management)')
    })

    it('falls back to module name when no query type', () => {
      const translator = (k) => `T(${k})`
      const title = parent.meta.titleFn({ query: {} }, translator)
      expect(title).toBe('T(category) T(management)')
    })
  })

  describe('beforeEnter guard', () => {
    const allowed = ['request', 'problem', 'change', 'release', 'asset']

    it.each(allowed)('allows %s as a valid type', (type) => {
      const next = vi.fn()
      parent.beforeEnter({ query: { type } }, {}, next)
      expect(next).toHaveBeenCalledWith()
    })

    it('redirects to 404 for an unknown type', () => {
      const next = vi.fn()
      parent.beforeEnter({ query: { type: 'gibberish' } }, {}, next)
      expect(next).toHaveBeenCalledWith({ name: '404' })
    })

    it('allows navigation when no type query is provided', () => {
      const next = vi.fn()
      parent.beforeEnter({ query: {} }, {}, next)
      expect(next).toHaveBeenCalledWith()
    })
  })

  describe('child routes', () => {
    it('defines a single default child', () => {
      expect(parent.children).toHaveLength(1)
      const child = parent.children[0]
      expect(child.path).toBe('')
      expect(child.name).toBe('admin.category')
      expect(typeof child.component).toBe('function')
      expect(child.meta).toEqual({ breadcrumbKey: 'category' })
    })
  })

  describe('lazy component loaders', () => {
    it('parent component loader returns a Promise', () => {
      expect(parent.component()).toBeInstanceOf(Promise)
    })

    it('list child component loader returns a Promise', () => {
      expect(parent.children[0].component()).toBeInstanceOf(Promise)
    })
  })
})

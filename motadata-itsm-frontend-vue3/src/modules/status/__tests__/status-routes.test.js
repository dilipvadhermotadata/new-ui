import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'StatusMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'StatusList', template: '<div />' } }))

import routes from '../status-routes'

describe('status-routes', () => {
  it('exports an array with a single parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  describe('parent route', () => {
    const parent = routes[0]

    it('uses the relative path "status" (no leading slash)', () => {
      expect(parent.path).toBe('status')
    })

    it('lazy-loads the main view component', () => {
      expect(typeof parent.component).toBe('function')
    })

    it('has moduleName meta set to "status"', () => {
      expect(parent.meta.moduleName).toBe('status')
    })

    it('has breadcrumbKey meta set to "status"', () => {
      expect(parent.meta.breadcrumbKey).toBe('status')
    })

    describe('meta.titleFn', () => {
      const translator = (k) => `t(${k})`

      it('returns the module name when route.query.type is missing', () => {
        const result = parent.meta.titleFn({ query: {} }, translator)
        expect(result).toBe('t(status)')
      })

      it('returns "<type> management" when route.query.type is set', () => {
        const result = parent.meta.titleFn({ query: { type: 'request' } }, translator)
        expect(result).toBe('t(request) t(management)')
      })

      it('treats empty string type as missing', () => {
        const result = parent.meta.titleFn({ query: { type: '' } }, translator)
        expect(result).toBe('t(status)')
      })
    })

    it('declares exactly one child route', () => {
      expect(parent.children).toHaveLength(1)
    })
  })

  describe('child route', () => {
    const child = routes[0].children[0]

    it('matches the empty path for the parent', () => {
      expect(child.path).toBe('')
    })

    it('has the route name "admin.status"', () => {
      expect(child.name).toBe('admin.status')
    })

    it('lazy-loads the list view component', () => {
      expect(typeof child.component).toBe('function')
    })

    it('has breadcrumbKey meta set to "status"', () => {
      expect(child.meta.breadcrumbKey).toBe('status')
    })
  })
})

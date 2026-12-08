import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/list.vue', () => ({ default: { name: 'ChatManagerList', template: '<div />' } }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import routes from '../chat-manager-routes'
import configs from '../config'

describe('chat-manager-routes', () => {
  it('exports an array of route definitions', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBe(1)
  })

  describe('root route', () => {
    const rootRoute = routes[0]

    it('has the correct path based on config routePrefix', () => {
      expect(rootRoute.path).toBe(`/${configs.routePrefix}`)
      expect(rootRoute.path).toBe('/chat-manager')
    })

    it('has a component defined (ContainerView)', () => {
      expect(rootRoute.component).toBeDefined()
    })

    it('has meta with moduleName from config', () => {
      expect(rootRoute.meta).toBeDefined()
      expect(rootRoute.meta.moduleName).toBe(configs.name)
      expect(rootRoute.meta.moduleName).toBe('chat-manager')
    })

    it('has children array', () => {
      expect(Array.isArray(rootRoute.children)).toBe(true)
      expect(rootRoute.children.length).toBe(1)
    })
  })

  describe('list child route', () => {
    const listRoute = routes[0].children[0]

    it('has an empty path (default child)', () => {
      expect(listRoute.path).toBe('')
    })

    it('has the correct name based on config routeNamePrefix', () => {
      expect(listRoute.name).toBe(configs.routeNamePrefix)
      expect(listRoute.name).toBe('chat-manager')
    })

    it('has a lazy-loaded component', () => {
      expect(listRoute.component).toBeDefined()
      expect(typeof listRoute.component).toBe('function')
    })

    it('lazy-loaded component returns a promise (dynamic import)', async () => {
      const result = listRoute.component()
      expect(typeof result.then).toBe('function')
    })

    it('has an empty meta object', () => {
      expect(listRoute.meta).toBeDefined()
      expect(listRoute.meta).toEqual({})
    })
  })

  describe('route structure validation', () => {
    it('root route path starts with /', () => {
      expect(routes[0].path.startsWith('/')).toBe(true)
    })

    it('child routes do not start with /', () => {
      routes[0].children.forEach((child) => {
        expect(child.path.startsWith('/')).toBe(false)
      })
    })

    it('all child routes have a name property', () => {
      routes[0].children.forEach((child) => {
        expect(child.name).toBeDefined()
        expect(typeof child.name).toBe('string')
      })
    })
  })
})

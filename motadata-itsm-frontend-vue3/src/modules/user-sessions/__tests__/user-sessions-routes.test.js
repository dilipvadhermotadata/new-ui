import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/list.vue', () => ({ default: { name: 'UserSessionsList', template: '<div />' } }))

import routes from '../user-sessions-routes.js'

describe('user-sessions-routes', () => {
  const [parentRoute] = routes

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent path is /user-sessions', () => {
    expect(parentRoute.path).toBe('/user-sessions')
  })

  it('parent meta includes moduleName', () => {
    expect(parentRoute.meta.moduleName).toBe('user-sessions')
  })

  it('parent component is the ContainerView (main.vue)', () => {
    expect(parentRoute.component).toBeDefined()
  })

  it('has exactly one child route', () => {
    expect(parentRoute.children).toHaveLength(1)
  })

  describe('child route (list)', () => {
    const child = parentRoute.children[0]

    it('has an empty path (index route)', () => {
      expect(child.path).toBe('')
    })

    it('has name "user-sessions"', () => {
      expect(child.name).toBe('user-sessions')
    })

    it('uses a lazy-loaded component', () => {
      expect(typeof child.component).toBe('function')
    })

    it('lazy-loaded component resolves to a Vue module', async () => {
      const mod = await child.component()
      expect(mod.default).toBeDefined()
    })
  })
})

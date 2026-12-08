import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'MyApprovalMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'MyApprovalList', template: '<div />' } }))
vi.mock('../views/detail.vue', () => ({
  default: { name: 'MyApprovalDetail', template: '<div />' },
}))

vi.mock('@constants', () => ({
  default: {
    APPROVAL: 'approval',
  },
}))

import routes from '../my-approval-routes'

describe('my-approval-routes', () => {
  it('exports an array of route definitions', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBe(1)
  })

  describe('root route', () => {
    const root = routes[0]

    it('has path /my-approval', () => {
      expect(root.path).toBe('/my-approval')
    })

    it('has lazy-loaded component', () => {
      expect(typeof root.component).toBe('function')
    })

    it('has moduleName in meta', () => {
      expect(root.meta).toBeDefined()
      expect(root.meta.moduleName).toBe('my-approval')
    })

    it('has children array', () => {
      expect(Array.isArray(root.children)).toBe(true)
      expect(root.children.length).toBe(2)
    })
  })

  describe('list route (child index)', () => {
    const listRoute = routes[0].children[0]

    it('has empty path (index route)', () => {
      expect(listRoute.path).toBe('')
    })

    it('has name "my-approval"', () => {
      expect(listRoute.name).toBe('my-approval')
    })

    it('has lazy-loaded component', () => {
      expect(typeof listRoute.component).toBe('function')
    })

    it('has empty meta object', () => {
      expect(listRoute.meta).toBeDefined()
      expect(typeof listRoute.meta).toBe('object')
    })
  })

  describe('detail route (child :id)', () => {
    const detailRoute = routes[0].children[1]

    it('has path ":id" with dynamic parameter', () => {
      expect(detailRoute.path).toBe(':id')
    })

    it('has name "my-approval.view"', () => {
      expect(detailRoute.name).toBe('my-approval.view')
    })

    it('has lazy-loaded component', () => {
      expect(typeof detailRoute.component).toBe('function')
    })

    it('has empty meta object', () => {
      expect(detailRoute.meta).toBeDefined()
      expect(typeof detailRoute.meta).toBe('object')
    })
  })

  describe('lazy-loaded components resolve correctly', () => {
    it('root component function is callable', () => {
      const rootComp = routes[0].component
      expect(() => rootComp()).not.toThrow()
    })

    it('list component function is callable', () => {
      const listComp = routes[0].children[0].component
      expect(() => listComp()).not.toThrow()
    })

    it('detail component function is callable', () => {
      const detailComp = routes[0].children[1].component
      expect(() => detailComp()).not.toThrow()
    })
  })
})

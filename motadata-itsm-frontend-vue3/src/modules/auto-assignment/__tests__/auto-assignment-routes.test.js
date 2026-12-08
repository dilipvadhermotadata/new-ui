import { describe, it, expect, vi } from 'vitest'

vi.mock('../config', () => ({
  default: {
    name: 'auto-assignment',
    translationKey: 'auto-assignment-module',
    routePrefix: 'auto-assignment',
    routeNamePrefix: 'admin.auto-assignment',
    directRoutesAvailable: false,
  },
}))

vi.mock('../views/main.vue', () => ({ default: { name: 'Main', template: '<div />' } }))
vi.mock('../views/auto-assignment.vue', () => ({ default: { name: 'AutoAssignment', template: '<div />' } }))

import routes from '../auto-assignment-routes'

describe('auto-assignment routes', () => {
  it('exports an array', () => {
    expect(Array.isArray(routes)).toBe(true)
  })

  it('contains exactly one parent route', () => {
    expect(routes).toHaveLength(1)
  })

  describe('parent route', () => {
    const parent = routes[0]

    it('uses path "auto-assignment" (no leading slash)', () => {
      expect(parent.path).toBe('auto-assignment')
      expect(parent.path).not.toMatch(/^\//)
    })

    it('has a lazy-loaded component (main.vue)', () => {
      expect(typeof parent.component).toBe('function')
    })

    it('has moduleName meta of "auto-assignment"', () => {
      expect(parent.meta.moduleName).toBe('auto-assignment')
    })

    it('has breadcrumbKey "automation"', () => {
      expect(parent.meta.breadcrumbKey).toBe('automation')
    })

    it('has exactly one child', () => {
      expect(parent.children).toHaveLength(1)
    })
  })

  describe('child route', () => {
    const child = routes[0].children[0]

    it('uses an empty path (index route)', () => {
      expect(child.path).toBe('')
    })

    it('has name from routeNamePrefix', () => {
      expect(child.name).toBe('admin.auto-assignment')
    })

    it('has a lazy-loaded component', () => {
      expect(typeof child.component).toBe('function')
    })

    it('has breadcrumbKey "auto_assignment"', () => {
      expect(child.meta.breadcrumbKey).toBe('auto_assignment')
    })
  })

  describe('lazy-loaded component functions', () => {
    it('parent component loader returns a promise', () => {
      const result = routes[0].component()
      expect(result).toBeInstanceOf(Promise)
    })

    it('child component loader returns a promise', () => {
      const result = routes[0].children[0].component()
      expect(result).toBeInstanceOf(Promise)
    })
  })
})

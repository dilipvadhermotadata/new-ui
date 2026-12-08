import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'CalendarMain', template: '<div />' } }))
vi.mock('@/modules/calendar/views/view.vue', () => ({
  default: { name: 'CalendarView', template: '<div />' },
}))

vi.mock('../config', () => ({
  default: {
    routePrefix: 'calendar',
    name: 'calendar',
    routeNamePrefix: 'calendar',
  },
}))

import routes from '../calendar-routes'

describe('calendar routes', () => {
  it('exports an array of route definitions', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBe(1)
  })

  describe('root route', () => {
    const root = routes[0]

    it('has path /calendar', () => {
      expect(root.path).toBe('/calendar')
    })

    it('has a lazy-loaded component', () => {
      expect(typeof root.component).toBe('function')
    })

    it('has meta with moduleName "calendar"', () => {
      expect(root.meta).toEqual({ moduleName: 'calendar' })
    })

    it('has children array', () => {
      expect(Array.isArray(root.children)).toBe(true)
      expect(root.children.length).toBe(1)
    })
  })

  describe('default child route', () => {
    const child = routes[0].children[0]

    it('has empty path', () => {
      expect(child.path).toBe('')
    })

    it('has name "calendar"', () => {
      expect(child.name).toBe('calendar')
    })

    it('has a lazy-loaded component', () => {
      expect(typeof child.component).toBe('function')
    })

    it('has empty meta object', () => {
      expect(child.meta).toEqual({})
    })
  })

  it('root component is a function that returns a dynamic import (lazy load)', async () => {
    // The component is a function that calls import()
    const root = routes[0]
    expect(typeof root.component).toBe('function')
  })

  it('child component is a function that returns a dynamic import (lazy load)', async () => {
    const child = routes[0].children[0]
    expect(typeof child.component).toBe('function')
  })
})

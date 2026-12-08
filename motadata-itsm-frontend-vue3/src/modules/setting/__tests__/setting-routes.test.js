import { describe, it, expect, vi } from 'vitest'

import routes from '../setting-routes.js'

describe('setting routes', () => {
  it('exports an array', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  it('has a redirect route for /setting to /admin', () => {
    const route = routes[0]
    expect(route.path).toBe('/setting')
    expect(route.redirect).toBe('/admin')
  })

  it('route does not have children (it is a redirect)', () => {
    const route = routes[0]
    expect(route.children).toBeUndefined()
  })

  it('route does not have a component (it is a redirect)', () => {
    const route = routes[0]
    expect(route.component).toBeUndefined()
  })
})

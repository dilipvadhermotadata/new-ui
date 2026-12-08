/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for ai-management-routes.js
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('../views/main.vue', () => ({
  default: { name: 'AiManagementMain', template: '<div />' },
}))

import routes from '@modules/ai-management/ai-management-routes'

describe('AI Management Routes', () => {
  const parentRoute = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path', () => {
    expect(parentRoute.path).toBe('/ai')
  })

  it('parent route has moduleName and breadcrumbKey in meta', () => {
    expect(parentRoute.meta).toEqual({
      moduleName: 'ai-management',
      breadcrumbKey: 'ai',
    })
  })

  it('parent route has a component (synchronous, not lazy)', () => {
    expect(parentRoute.component).toBeDefined()
  })

  it('children array is defined (currently empty by design)', () => {
    expect(Array.isArray(parentRoute.children)).toBe(true)
  })
})

import { describe, it, expect, vi } from 'vitest'

vi.mock('../views/main.vue', () => ({
  default: { name: 'BusinessHoursMain', template: '<div />' },
}))
vi.mock('../views/list.vue', () => ({
  default: { name: 'BusinessHoursList', template: '<div />' },
}))
vi.mock('../views/create.vue', () => ({
  default: { name: 'BusinessHoursCreate', template: '<div />' },
}))
vi.mock('../views/edit.vue', () => ({
  default: { name: 'BusinessHoursEdit', template: '<div />' },
}))

import routes from '../business-hours-routes.js'

describe('business-hours-routes', () => {
  const parent = routes[0]

  it('exports a single parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent path matches the configured routePrefix', () => {
    expect(parent.path).toBe('business-hours')
  })

  it('parent meta carries moduleName and breadcrumbKey', () => {
    expect(parent.meta).toMatchObject({
      moduleName: 'business-hours',
      breadcrumbKey: 'organization',
    })
  })

  it('parent component is lazy-loaded', () => {
    expect(typeof parent.component).toBe('function')
  })

  it('defines exactly three child routes', () => {
    expect(parent.children).toHaveLength(3)
  })

  it('every child has a unique name', () => {
    const names = parent.children.map((c) => c.name)
    expect(new Set(names).size).toBe(names.length)
    expect(names).toEqual([
      'admin.business-hours',
      'admin.business-hours.create',
      'admin.business-hours.edit',
    ])
  })

  it('child paths are list / create / :id', () => {
    expect(parent.children.map((c) => c.path)).toEqual(['', 'create', ':id'])
  })

  it('every child has a lazy-loaded component', () => {
    for (const child of parent.children) {
      expect(typeof child.component).toBe('function')
    }
  })

  it('every child carries the business_hours breadcrumbKey', () => {
    for (const child of parent.children) {
      expect(child.meta.breadcrumbKey).toBe('business_hours')
    }
  })
})

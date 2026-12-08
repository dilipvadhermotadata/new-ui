import { describe, it, expect, vi } from 'vitest'

vi.mock('../views/main.vue', () => ({
  default: { name: 'MainStub', template: '<div/>' },
}))
vi.mock('../views/support-console.vue', () => ({
  default: { name: 'SupportConsoleStub', template: '<div/>' },
}))

import routes from '../support-console-routes'

describe('support-console-routes', () => {
  it('exports an array with one container entry', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('mounts the container at the support-console path', () => {
    expect(routes[0].path).toBe('support-console')
  })

  it('attaches moduleName + nonLinked breadcrumb meta', () => {
    expect(routes[0].meta.moduleName).toBe('support-console')
    expect(routes[0].meta.nonLinked).toBe(true)
  })

  it('breadcrumbKey is a function returning the translated organization label', () => {
    const t = vi.fn((k) => `t:${k}`)
    expect(typeof routes[0].meta.breadcrumbKey).toBe('function')
    expect(routes[0].meta.breadcrumbKey({}, t)).toBe('t:organization')
  })

  it('child route is namespaced under admin.support-console', () => {
    const child = routes[0].children[0]
    expect(child.name).toBe('admin.support-console')
    expect(child.path).toBe('')
  })

  it('child titleFn returns translated application_maintenance', () => {
    const t = vi.fn((k) => `t:${k}`)
    const child = routes[0].children[0]
    expect(typeof child.meta.titleFn).toBe('function')
    expect(child.meta.titleFn({}, t)).toBe('t:application_maintenance')
  })

  it('lazy-loads each component (function for code-splitting)', () => {
    expect(typeof routes[0].component).toBe('function')
    expect(typeof routes[0].children[0].component).toBe('function')
  })
})

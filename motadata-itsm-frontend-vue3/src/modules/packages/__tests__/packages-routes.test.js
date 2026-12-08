import { describe, it, expect, vi } from 'vitest'

// Mock view components to prevent dynamic-import races during teardown
vi.mock('../views/main.vue', () => ({ default: { name: 'MainStub', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'ListStub', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'CreateStub', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'EditStub', template: '<div />' } }))

vi.mock('@router/lazy-loader', () => ({
  default: () => ({ name: 'LazyStub', template: '<div />' }),
}))

import routes from '../packages-routes'

describe('packages-routes', () => {
  const parent = routes[0]

  it('has correct path prefix', () => {
    expect(parent.path).toBe('packages')
  })

  it('has moduleName in meta', () => {
    expect(parent.meta.moduleName).toBe('packages')
  })

  it('has breadcrumbKey in meta', () => {
    expect(parent.meta.breadcrumbKey).toBe('patch_management')
  })

  it('has lazy-loaded component', () => {
    expect(typeof parent.component).toBe('function')
  })

  it('defines 3 child routes', () => {
    expect(parent.children).toHaveLength(3)
  })

  it('child routes have correct names', () => {
    const names = parent.children.map((r) => r.name)
    expect(names).toContain('admin.packages')
    expect(names).toContain('admin.packages.create')
    expect(names).toContain('admin.packages.edit')
  })

  it('all child components are lazy-loaded', () => {
    parent.children.forEach((child) => {
      expect(typeof child.component).toBe('function')
    })
  })

  it('list route has breadcrumbKey', () => {
    const list = parent.children.find((r) => r.name === 'admin.packages')
    expect(list.meta.breadcrumbKey).toBe('packages')
  })

  it('parent component is a callable function (lazy-load)', () => {
    // Invoking the lazy-load returns a Promise (dynamic import)
    const result = parent.component()
    expect(result).toBeInstanceOf(Promise)
  })

  it('all child components are callable functions (lazy-load)', () => {
    parent.children.forEach((child) => {
      const result = child.component()
      expect(result).toBeInstanceOf(Promise)
    })
  })
})

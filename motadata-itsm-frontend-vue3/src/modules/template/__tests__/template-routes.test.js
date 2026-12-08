import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'TemplateMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'TemplateList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'TemplateCreate', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'TemplateEdit', template: '<div />' } }))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))

import routes from '../template-routes'

describe('template/template-routes.js', () => {
  const root = routes[0]
  const t = (key) => key

  it('exports an array with one root route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('root path is "templates"', () => {
    expect(root.path).toBe('templates')
  })

  it('root meta.moduleName is "templates"', () => {
    expect(root.meta.moduleName).toBe('templates')
  })

  it('root meta.breadcrumbKey is "template"', () => {
    expect(root.meta.breadcrumbKey).toBe('template')
  })

  it('root has a lazy-loaded component', () => {
    expect(typeof root.component).toBe('function')
  })

  describe('titleFn', () => {
    it('returns module management when query.type is provided', () => {
      const result = root.meta.titleFn({ query: { type: 'request' } }, t)
      expect(result).toBe('request management')
    })

    it('falls back to config.name when query.type is absent', () => {
      const result = root.meta.titleFn({ query: {} }, t)
      expect(result).toBe('templates')
    })
  })

  describe('beforeEnter guard', () => {
    const next = vi.fn()

    it('calls next() when query.type is undefined', () => {
      root.beforeEnter({ query: {} }, {}, next)
      expect(next).toHaveBeenCalledWith()
    })

    it('calls next() when query.type is a valid module', () => {
      root.beforeEnter({ query: { type: 'request' } }, {}, next)
      expect(next).toHaveBeenCalledWith()
    })

    it('redirects to 404 when query.type is an invalid module', () => {
      root.beforeEnter({ query: { type: 'unknown' } }, {}, next)
      expect(next).toHaveBeenCalledWith({ name: '404' })
    })

    it('allows all four valid module types', () => {
      for (const type of ['request', 'problem', 'change', 'release']) {
        next.mockClear()
        root.beforeEnter({ query: { type } }, {}, next)
        expect(next).toHaveBeenCalledWith()
      }
    })
  })

  describe('children', () => {
    it('has 3 children: list, create, edit', () => {
      expect(root.children).toHaveLength(3)
    })

    it('list child (empty path) has name "admin.templates"', () => {
      const child = root.children.find((c) => c.path === '')
      expect(child.name).toBe('admin.templates')
    })

    it('create child has name "admin.templates.create"', () => {
      const child = root.children.find((c) => c.path === 'create')
      expect(child.name).toBe('admin.templates.create')
    })

    it('edit child has name "admin.templates.edit"', () => {
      const child = root.children.find((c) => c.path === ':id')
      expect(child.name).toBe('admin.templates.edit')
    })

    it('all children have lazy-loaded components', () => {
      root.children.forEach((c) => expect(typeof c.component).toBe('function'))
    })
  })
})

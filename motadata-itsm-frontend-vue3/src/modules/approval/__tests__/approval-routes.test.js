import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'ApprovalMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'ApprovalList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'ApprovalCreate', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'ApprovalEdit', template: '<div />' } }))

import routes from '../approval-routes'

describe('approval-routes', () => {
  const parent = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent path uses approval-workflow prefix without leading slash', () => {
    expect(parent.path).toBe('approval-workflow')
    expect(parent.path).not.toMatch(/^\//)
  })

  it('parent has lazy-loaded component', () => {
    expect(typeof parent.component).toBe('function')
  })

  it('parent meta has moduleName and breadcrumbKey', () => {
    expect(parent.meta.moduleName).toBe('approval')
    expect(parent.meta.breadcrumbKey).toBe('automation')
  })

  it('parent has 3 children: list, create, edit', () => {
    expect(parent.children).toHaveLength(3)
    const names = parent.children.map((c) => c.name)
    expect(names).toEqual(['admin.approval', 'admin.approval.create', 'admin.approval.edit'])
  })

  describe('list child route', () => {
    const list = parent.children[0]

    it('uses empty path (index)', () => {
      expect(list.path).toBe('')
    })

    it('has lazy-loaded component', () => {
      expect(typeof list.component).toBe('function')
    })

    it('has approval breadcrumbKey', () => {
      expect(list.meta.breadcrumbKey).toBe('approval')
    })

    it('exposes a titleFn that combines approval + workflow', () => {
      expect(typeof list.meta.titleFn).toBe('function')
      const result = list.meta.titleFn(null, (k) => k.toUpperCase())
      expect(result).toBe('APPROVAL WORKFLOW')
    })
  })

  describe('create child route', () => {
    const create = parent.children[1]

    it('uses path "create"', () => {
      expect(create.path).toBe('create')
    })

    it('has lazy-loaded component', () => {
      expect(typeof create.component).toBe('function')
    })

    it('has approval breadcrumbKey', () => {
      expect(create.meta.breadcrumbKey).toBe('approval')
    })
  })

  describe('edit child route', () => {
    const edit = parent.children[2]

    it('uses dynamic path with moduleName and id params', () => {
      expect(edit.path).toBe(':moduleName/:id')
    })

    it('has lazy-loaded component', () => {
      expect(typeof edit.component).toBe('function')
    })

    it('has approval breadcrumbKey', () => {
      expect(edit.meta.breadcrumbKey).toBe('approval')
    })
  })

  describe('lazy component loaders', () => {
    it('parent component loader returns a Promise', () => {
      expect(parent.component()).toBeInstanceOf(Promise)
    })

    it('list child component loader returns a Promise', () => {
      expect(parent.children[0].component()).toBeInstanceOf(Promise)
    })

    it('create child component loader returns a Promise', () => {
      expect(parent.children[1].component()).toBeInstanceOf(Promise)
    })

    it('edit child component loader returns a Promise', () => {
      expect(parent.children[2].component()).toBeInstanceOf(Promise)
    })
  })
})

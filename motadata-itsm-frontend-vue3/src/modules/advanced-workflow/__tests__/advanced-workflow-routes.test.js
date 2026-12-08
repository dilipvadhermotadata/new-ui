/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for advanced-workflow-routes.js
 */
import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({
  default: { name: 'AdvancedWorkflowMain', template: '<div />' },
}))
vi.mock('../views/list.vue', () => ({
  default: { name: 'AdvancedWorkflowList', template: '<div />' },
}))
vi.mock('../views/create.vue', () => ({
  default: { name: 'AdvancedWorkflowCreate', template: '<div />' },
}))
vi.mock('../views/edit.vue', () => ({
  default: { name: 'AdvancedWorkflowEdit', template: '<div />' },
}))

import routes from '@modules/advanced-workflow/advanced-workflow-routes'

describe('Advanced Workflow Routes', () => {
  const parentRoute = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path', () => {
    expect(parentRoute.path).toBe('workflow')
  })

  it('parent route has moduleName and breadcrumbKey in meta', () => {
    expect(parentRoute.meta).toEqual({
      moduleName: 'advanced-workflow',
      breadcrumbKey: 'automation',
    })
  })

  it('parent route has lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('defines three child routes', () => {
    expect(Array.isArray(parentRoute.children)).toBe(true)
    expect(parentRoute.children).toHaveLength(3)
  })

  describe('child routes', () => {
    // Looked up by name, not by index, so adding a route does not break every
    // assertion below it.
    const childNamed = (name) => parentRoute.children.find((r) => r.name === name)

    it('list route has empty path with admin prefix name', () => {
      const listRoute = childNamed('admin.advanced-workflow')
      expect(listRoute.path).toBe('')
      expect(listRoute.meta).toEqual({ breadcrumbKey: 'workflow' })
      expect(typeof listRoute.component).toBe('function')
    })

    it('create route has create path and .create name', () => {
      const createRoute = childNamed('admin.advanced-workflow.create')
      expect(createRoute.path).toBe('create')
      expect(typeof createRoute.component).toBe('function')
    })

    it('edit route has :moduleName/:id path and .edit name', () => {
      const editRoute = childNamed('admin.advanced-workflow.edit')
      expect(editRoute.path).toBe(':moduleName/:id')
      expect(typeof editRoute.component).toBe('function')
    })

    it('all child route names are unique', () => {
      const names = parentRoute.children.map((r) => r.name)
      expect(new Set(names).size).toBe(names.length)
    })

    // ── Thunk invocation: covers the `() => import(...)` arrow bodies ────
    it('parent component thunk returns a Promise when invoked', () => {
      const result = parentRoute.component()
      expect(result).toBeInstanceOf(Promise)
      result.catch(() => {})
    })

    it('every child component thunk returns a Promise when invoked', () => {
      for (const child of parentRoute.children) {
        const result = child.component()
        expect(result).toBeInstanceOf(Promise)
        result.catch(() => {})
      }
    })

    it('every child component thunk is a distinct function reference', () => {
      const fns = parentRoute.children.map((c) => c.component)
      expect(new Set(fns).size).toBe(fns.length)
      // parent is also distinct from each child
      for (const fn of fns) {
        expect(fn).not.toBe(parentRoute.component)
      }
    })

    it('child paths are unique', () => {
      const paths = parentRoute.children.map((r) => r.path)
      expect(new Set(paths).size).toBe(paths.length)
    })
  })
})

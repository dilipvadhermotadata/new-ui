/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for workflow-definition-routes.js
 */
import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'WorkflowDefinitionMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'WorkflowDefinitionList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'WorkflowDefinitionCreate', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'WorkflowDefinitionEdit', template: '<div />' } }))

import routes from '@modules/workflow-definition/workflow-definition-routes'

describe('Workflow Definition Routes', () => {
  const parentRoute = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path', () => {
    expect(parentRoute.path).toBe('workflow-definition')
  })

  it('parent route has moduleName and breadcrumbKey in meta', () => {
    expect(parentRoute.meta).toEqual({
      moduleName: 'workflow-definition',
      breadcrumbKey: 'discovery_and_agents',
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
    it('list route has empty path with admin prefix name', () => {
      const listRoute = parentRoute.children[0]
      expect(listRoute.path).toBe('')
      expect(listRoute.name).toBe('admin.workflow-definition')
      expect(listRoute.meta).toEqual({ breadcrumbKey: 'discovery_pattern' })
      expect(typeof listRoute.component).toBe('function')
    })

    it('create route has create path and .create name', () => {
      const createRoute = parentRoute.children[1]
      expect(createRoute.path).toBe('create')
      expect(createRoute.name).toBe('admin.workflow-definition.create')
      expect(typeof createRoute.component).toBe('function')
    })

    it('edit route has :id/edit path and .edit name', () => {
      const editRoute = parentRoute.children[2]
      expect(editRoute.path).toBe(':id/edit')
      expect(editRoute.name).toBe('admin.workflow-definition.edit')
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

    it('child component thunks return Promises when invoked (covers arrow bodies)', () => {
      for (const child of parentRoute.children) {
        const result = child.component()
        expect(result).toBeInstanceOf(Promise)
        result.catch(() => {})
      }
    })

    // ── Additional invariants ──────────────────────────────────────────
    it('child paths are unique', () => {
      const paths = parentRoute.children.map((r) => r.path)
      expect(new Set(paths).size).toBe(paths.length)
    })

    it('all child names start with admin.workflow-definition', () => {
      for (const child of parentRoute.children) {
        expect(child.name.startsWith('admin.workflow-definition')).toBe(true)
      }
    })

    it('parent path uses config.routePrefix exactly', () => {
      // config.routePrefix === 'workflow-definition' (no leading slash)
      expect(parentRoute.path).toBe('workflow-definition')
    })
  })
})

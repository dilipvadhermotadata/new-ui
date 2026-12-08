import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({
  default: (loader) => loader,
}))
vi.mock('../views/main.vue', () => ({
  default: { name: 'KnowledgeMain', template: '<div />' },
}))
// Stub lazy-loaded views so dynamic imports resolve without triggering vite's
// full .vue compile chain during teardown (skill pitfall #8).
vi.mock('../views/list.vue', () => ({ default: { name: 'KnowledgeList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({
  default: { name: 'KnowledgeCreate', template: '<div />' },
}))
vi.mock('../views/read.vue', () => ({ default: { name: 'KnowledgeRead', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'KnowledgeEdit', template: '<div />' } }))

import routes from '../knowledge-routes'

describe('knowledge-routes', () => {
  const parent = routes[0]

  it('exports a single parent route', () => {
    expect(routes).toHaveLength(1)
  })

  it('parent path uses the configured prefix', () => {
    expect(parent.path).toBe('/knowledge')
  })

  it('parent meta carries moduleName and title', () => {
    expect(parent.meta).toMatchObject({ moduleName: 'knowledge', title: 'Knowledge' })
  })

  it('has four child routes with unique names', () => {
    expect(parent.children).toHaveLength(4)
    const names = parent.children.map((c) => c.name)
    expect(new Set(names).size).toBe(4)
    expect(names).toEqual(['knowledge', 'knowledge.create', 'knowledge.read', 'knowledge.edit'])
  })

  it('defines the right paths for each child', () => {
    const paths = parent.children.map((c) => c.path)
    expect(paths).toEqual(['', 'create', ':id/read', ':id/edit'])
  })

  it('every child has a lazy-loaded component and a meta title', () => {
    for (const child of parent.children) {
      expect(typeof child.component).toBe('function')
      expect(child.meta.title).toBeDefined()
    }
  })

  it('parent component is a thunk resolving to ContainerView', async () => {
    expect(typeof parent.component).toBe('function')
    const mod = await parent.component()
    expect(mod.default).toBe((await import('../views/main.vue')).default)
  })

  // ── Coverage for the `() => import(...)` arrow bodies ────────────────────
  it('child component thunks return Promises when invoked', () => {
    // Invoking the thunk exercises the dynamic-import expression body that v8
    // tracks as a separate statement. We don't await — the stubbed views
    // resolve fast but we don't want to depend on resolution order.
    for (const child of parent.children) {
      const result = child.component()
      expect(result).toBeInstanceOf(Promise)
      result.catch(() => {}) // silence in case vite changes resolution
    }
  })

  // ── Per-child name/path/meta exact-match ─────────────────────────────────
  it('list child: path "", name "knowledge", meta.title "Knowledge"', () => {
    const c = parent.children.find((x) => x.name === 'knowledge')
    expect(c.path).toBe('')
    expect(c.meta.title).toBe('Knowledge')
  })

  it('create child: path "create", name "knowledge.create", meta.title "Create Knowledge"', () => {
    const c = parent.children.find((x) => x.name === 'knowledge.create')
    expect(c.path).toBe('create')
    expect(c.meta.title).toBe('Create Knowledge')
  })

  it('read child: path ":id/read", name "knowledge.read", meta.title "Knowledge Article"', () => {
    const c = parent.children.find((x) => x.name === 'knowledge.read')
    expect(c.path).toBe(':id/read')
    expect(c.meta.title).toBe('Knowledge Article')
  })

  it('edit child: path ":id/edit", name "knowledge.edit", meta.title "Edit Knowledge"', () => {
    const c = parent.children.find((x) => x.name === 'knowledge.edit')
    expect(c.path).toBe(':id/edit')
    expect(c.meta.title).toBe('Edit Knowledge')
  })

  it('all child route names start with the knowledge prefix', () => {
    for (const child of parent.children) {
      expect(child.name.startsWith('knowledge')).toBe(true)
    }
  })

  it('all child paths are unique', () => {
    const paths = parent.children.map((c) => c.path)
    expect(new Set(paths).size).toBe(paths.length)
  })
})

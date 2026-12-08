import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))
vi.mock('@/modules/remote-deployment/views/main.vue', () => ({
  default: { name: 'RdMain', template: '<div />' },
}))
vi.mock('@/modules/remote-deployment/views/list.vue', () => ({
  default: { name: 'RdList', template: '<div />' },
}))
vi.mock('@/modules/remote-deployment/views/create.vue', () => ({
  default: { name: 'RdCreate', template: '<div />' },
}))
vi.mock('@/modules/remote-deployment/views/edit.vue', () => ({
  default: { name: 'RdEdit', template: '<div />' },
}))
vi.mock('@/modules/remote-deployment/views/view.vue', () => ({
  default: { name: 'RdView', template: '<div />' },
}))

import routes from '../remote-deployment-routes.js'

describe('remote-deployment-routes', () => {
  const parent = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent path includes :configType param', () => {
    expect(parent.path).toBe('/remote-deployment/:configType')
  })

  it('parent route attaches moduleName via meta', () => {
    expect(parent.meta).toEqual({ moduleName: 'remote-deployment' })
  })

  it('parent has a lazy-loaded component', () => {
    expect(typeof parent.component).toBe('function')
  })

  it('defines exactly four child routes', () => {
    expect(parent.children).toHaveLength(4)
  })

  it('all child routes have lazy-loaded components', () => {
    expect(parent.children.every((r) => typeof r.component === 'function')).toBe(true)
  })

  it('list child route — empty path, name "remote-deployment"', () => {
    const list = parent.children.find((r) => r.path === '')
    expect(list).toBeDefined()
    expect(list.name).toBe('remote-deployment')
  })

  it('create child route — path "create", name "remote-deployment.create"', () => {
    const create = parent.children.find((r) => r.path === 'create')
    expect(create).toBeDefined()
    expect(create.name).toBe('remote-deployment.create')
  })

  it('edit child route — path "edit/:id", name "remote-deployment.edit"', () => {
    const edit = parent.children.find((r) => r.path === 'edit/:id')
    expect(edit).toBeDefined()
    expect(edit.name).toBe('remote-deployment.edit')
  })

  it('view child route — path ":id", name "remote-deployment.view"', () => {
    const view = parent.children.find((r) => r.path === ':id')
    expect(view).toBeDefined()
    expect(view.name).toBe('remote-deployment.view')
  })

  it('child route names are unique', () => {
    const names = parent.children.map((r) => r.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it('resolves each lazy loader to its view component', async () => {
    const resolved = await Promise.all([
      parent.component(),
      ...parent.children.map((r) => r.component()),
    ])
    expect(resolved.map((m) => m.default.name)).toEqual([
      'RdMain',
      'RdList',
      'RdCreate',
      'RdEdit',
      'RdView',
    ])
  })
})

import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'ScenarioMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'ScenarioList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'ScenarioCreate', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'ScenarioEdit', template: '<div />' } }))

import routes from '../scenario-routes'

describe('scenario-routes', () => {
  const root = routes[0]

  it('exports an array with one root route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('root path is scenario', () => {
    expect(root.path).toBe('scenario')
  })

  it('root component is a lazy import function', () => {
    expect(typeof root.component).toBe('function')
  })

  it('root meta.moduleName is scenario', () => {
    expect(root.meta.moduleName).toBe('scenario')
  })

  it('root meta.breadcrumbKey is automation', () => {
    expect(root.meta.breadcrumbKey).toBe('automation')
  })

  it('has 3 child routes', () => {
    expect(root.children).toHaveLength(3)
  })

  it('list child has empty path and name admin.scenario', () => {
    const list = root.children[0]
    expect(list.path).toBe('')
    expect(list.name).toBe('admin.scenario')
  })

  it('create child has path create and name admin.scenario.create', () => {
    const create = root.children[1]
    expect(create.path).toBe('create')
    expect(create.name).toBe('admin.scenario.create')
  })

  it('edit child has path :moduleName/:id and name admin.scenario.edit', () => {
    const edit = root.children[2]
    expect(edit.path).toBe(':moduleName/:id')
    expect(edit.name).toBe('admin.scenario.edit')
  })

  it('all child components are lazy import functions', () => {
    root.children.forEach((child) => {
      expect(typeof child.component).toBe('function')
    })
  })
})

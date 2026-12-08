import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'ProjectMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'ProjectList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'ProjectCreate', template: '<div />' } }))
vi.mock('../views/edit-planning.vue', () => ({ default: { name: 'ProjectEditPlanning', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'ProjectEdit', template: '<div />' } }))
vi.mock('../views/view.vue', () => ({ default: { name: 'ProjectView', template: '<div />' } }))

import routes from '../project-routes'

describe('project-routes', () => {
  const parent = routes[0]

  it('exports a single parent route at /project', () => {
    expect(routes).toHaveLength(1)
    expect(parent.path).toBe('/project')
  })

  it('parent route has moduleName in meta', () => {
    expect(parent.meta.moduleName).toBe('project')
  })

  it('parent component is lazy-loaded', () => {
    expect(typeof parent.component).toBe('function')
  })

  it('defines 5 child routes with correct names', () => {
    expect(parent.children).toHaveLength(5)
    const names = parent.children.map((r) => r.name)
    expect(names).toEqual([
      'project',
      'project.create',
      'project.edit',
      'project.edit-project',
      'project.view',
    ])
  })

  it('child routes are lazy-loaded', () => {
    for (const child of parent.children) {
      expect(typeof child.component).toBe('function')
    }
  })

  it('edit route has :id param', () => {
    const editRoute = parent.children.find((r) => r.name === 'project.edit')
    expect(editRoute.path).toBe('edit/:id')
  })

  it('view route has :id param', () => {
    const viewRoute = parent.children.find((r) => r.name === 'project.view')
    expect(viewRoute.path).toBe(':id')
  })
})

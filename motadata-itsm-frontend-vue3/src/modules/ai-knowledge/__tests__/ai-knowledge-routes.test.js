import { describe, it, expect, vi } from 'vitest'

vi.mock('@/modules/ai-management/views/main.vue', () => ({
  default: { name: 'ContainerStub', template: '<div/>' },
}))

import routes from '../ai-knowledge-routes.js'

describe('ai-knowledge-routes', () => {
  it('exports an array with one container entry', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('mounts the container at the knowledge path', () => {
    expect(routes[0].path).toBe('knowledge')
  })

  it('attaches breadcrumb meta with nonLinked flag', () => {
    expect(routes[0].meta.moduleName).toBe('ai-knowledge')
    expect(routes[0].meta.breadcrumbKey).toBe('ai')
    expect(routes[0].meta.nonLinked).toBe(true)
  })

  it('declares the documented child routes', () => {
    const childPaths = routes[0].children.map((c) => c.path)
    expect(childPaths).toEqual(
      expect.arrayContaining(['', ':id', ':folderId/collection/:id'])
    )
  })

  it('namespaces child route names under admin.knowledge', () => {
    routes[0].children.forEach((c) => {
      if (c.name) expect(c.name.startsWith('admin.knowledge')).toBe(true)
    })
  })

  it('marks every child as nonLinked in breadcrumbs', () => {
    routes[0].children.forEach((c) => {
      expect(c.meta.nonLinked).toBe(true)
    })
  })

  it('lazy-loads each child component', () => {
    routes[0].children.forEach((c) => {
      expect(typeof c.component).toBe('function')
    })
  })
})

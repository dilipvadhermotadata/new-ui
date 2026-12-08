import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('@/modules/auto-task-create/views/main.vue', () => ({
  default: { name: 'AutoTaskCreateMain', template: '<div />' },
}))
vi.mock('@/modules/auto-task-create/views/list.vue', () => ({
  default: { name: 'AutoTaskCreateList', template: '<div />' },
}))
vi.mock('@/modules/auto-task-create/views/create.vue', () => ({
  default: { name: 'AutoTaskCreateCreate', template: '<div />' },
}))
vi.mock('@/modules/auto-task-create/views/edit.vue', () => ({
  default: { name: 'AutoTaskCreateEdit', template: '<div />' },
}))

import routes from '../auto-task-create-routes'
import config from '../config'

describe('auto-task-create-routes', () => {
  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  describe('parent route', () => {
    const parent = routes[0]

    it('uses config.routePrefix as path (no leading slash — admin child module)', () => {
      expect(parent.path).toBe(config.routePrefix)
      expect(parent.path).toBe('auto-task-create')
    })

    it('lazy-loads main.vue', async () => {
      expect(typeof parent.component).toBe('function')
      expect((await parent.component()).default.name).toBe('AutoTaskCreateMain')
    })

    it('declares moduleName and breadcrumbKey in meta', () => {
      expect(parent.meta).toEqual({
        moduleName: 'auto-task-create',
        breadcrumbKey: 'automation',
      })
    })

    it('has 3 children (list, create, edit)', () => {
      expect(Array.isArray(parent.children)).toBe(true)
      expect(parent.children).toHaveLength(3)
    })
  })

  describe('list (default) child', () => {
    const child = routes[0].children[0]

    it('has empty path so it matches the parent', () => {
      expect(child.path).toBe('')
    })

    it('uses the routeNamePrefix as its name', () => {
      expect(child.name).toBe(config.routeNamePrefix)
      expect(child.name).toBe('admin.auto-task-create')
    })

    it('lazy-loads list.vue', async () => {
      expect(typeof child.component).toBe('function')
      expect((await child.component()).default.name).toBe('AutoTaskCreateList')
    })

    it('declares task_schedule breadcrumb', () => {
      expect(child.meta).toEqual({ breadcrumbKey: 'task_schedule' })
    })
  })

  describe('create child', () => {
    const child = routes[0].children[1]

    it('uses path "create"', () => {
      expect(child.path).toBe('create')
    })

    it('appends .create to the routeNamePrefix', () => {
      expect(child.name).toBe('admin.auto-task-create.create')
    })

    it('lazy-loads create.vue', async () => {
      expect(typeof child.component).toBe('function')
      expect((await child.component()).default.name).toBe('AutoTaskCreateCreate')
    })

    it('has empty meta', () => {
      expect(child.meta).toEqual({})
    })
  })

  describe('edit child', () => {
    const child = routes[0].children[2]

    it('uses dynamic :id segment', () => {
      expect(child.path).toBe(':id')
    })

    it('appends .edit to the routeNamePrefix', () => {
      expect(child.name).toBe('admin.auto-task-create.edit')
    })

    it('lazy-loads edit.vue', async () => {
      expect(typeof child.component).toBe('function')
      expect((await child.component()).default.name).toBe('AutoTaskCreateEdit')
    })

    it('has empty meta', () => {
      expect(child.meta).toEqual({})
    })
  })
})

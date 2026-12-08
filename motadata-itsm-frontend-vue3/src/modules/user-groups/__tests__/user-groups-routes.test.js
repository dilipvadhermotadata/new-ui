import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'UserGroupsMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'UserGroupsList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'UserGroupsCreate', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'UserGroupsEdit', template: '<div />' } }))

import routes from '../user-groups-routes'
import config from '../config'

describe('user-groups routes', () => {
  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  describe('parent route', () => {
    const parent = routes[0]

    it('uses config.routePrefix as path (no leading slash)', () => {
      expect(parent.path).toBe(config.routePrefix)
      expect(parent.path).toBe('user-groups')
    })

    it('lazy-loads main.vue', () => {
      expect(typeof parent.component).toBe('function')
    })

    it('declares moduleName, breadcrumbKey, and nonLinked in meta', () => {
      expect(parent.meta.moduleName).toBe('user-groups')
      expect(parent.meta.breadcrumbKey).toBe('user')
      expect(parent.meta.nonLinked).toBe(true)
    })

    it('has 3 children (list, create, edit)', () => {
      expect(Array.isArray(parent.children)).toBe(true)
      expect(parent.children).toHaveLength(3)
    })
  })

  describe('list child', () => {
    const child = routes[0].children[0]

    it('uses :groupType dynamic param as path', () => {
      expect(child.path).toBe(':groupType')
    })

    it('uses routeNamePrefix as its name', () => {
      expect(child.name).toBe(config.routeNamePrefix)
      expect(child.name).toBe('admin.user-groups')
    })

    it('lazy-loads list.vue', () => {
      expect(typeof child.component).toBe('function')
    })

    it('has a titleFn in meta', () => {
      expect(typeof child.meta.titleFn).toBe('function')
    })

    it('titleFn combines groupType with plural group label', () => {
      const t = (k) => k
      const tc = (k) => k
      const result = child.meta.titleFn({ params: { groupType: 'technician' } }, t, tc)
      expect(result).toBe('technician group')
    })
  })

  describe('create child', () => {
    const child = routes[0].children[1]

    it('path is :groupType/create', () => {
      expect(child.path).toBe(':groupType/create')
    })

    it('name appends .create to routeNamePrefix', () => {
      expect(child.name).toBe(`${config.routeNamePrefix}.create`)
      expect(child.name).toBe('admin.user-groups.create')
    })

    it('lazy-loads create.vue', () => {
      expect(typeof child.component).toBe('function')
    })

    it('has empty meta', () => {
      expect(child.meta).toEqual({})
    })
  })

  describe('edit child', () => {
    const child = routes[0].children[2]

    it('path is :groupType/:id', () => {
      expect(child.path).toBe(':groupType/:id')
    })

    it('name appends .edit to routeNamePrefix', () => {
      expect(child.name).toBe(`${config.routeNamePrefix}.edit`)
      expect(child.name).toBe('admin.user-groups.edit')
    })

    it('lazy-loads edit.vue', () => {
      expect(typeof child.component).toBe('function')
    })

    it('has empty meta', () => {
      expect(child.meta).toEqual({})
    })
  })
})

import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'ChangeModelMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'ChangeModelList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'ChangeModelCreate', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'ChangeModelEdit', template: '<div />' } }))

import routes from '../change-model-routes'
import config from '../config'

describe('change-model-routes', () => {
  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  describe('parent route', () => {
    const parent = routes[0]

    it('uses config.routePrefix as path', () => {
      expect(parent.path).toBe(config.routePrefix)
      expect(parent.path).toBe('change-model')
    })

    it('lazy-loads main.vue', () => {
      expect(typeof parent.component).toBe('function')
    })

    it('has moduleName in meta', () => {
      expect(parent.meta.moduleName).toBe('change-model')
    })

    it('has 3 children (list, create, edit)', () => {
      expect(Array.isArray(parent.children)).toBe(true)
      expect(parent.children).toHaveLength(3)
    })
  })

  describe('list child', () => {
    const child = routes[0].children[0]

    it('uses :moduleName dynamic param as path', () => {
      expect(child.path).toBe(':moduleName')
    })

    it('uses routeNamePrefix as its name', () => {
      expect(child.name).toBe(config.routeNamePrefix)
      expect(child.name).toBe('change-model')
    })

    it('lazy-loads list.vue', () => {
      expect(typeof child.component).toBe('function')
    })

    it('has transition_model breadcrumbKey in meta', () => {
      expect(child.meta.breadcrumbKey).toBe('transition_model')
    })
  })

  describe('create child', () => {
    const child = routes[0].children[1]

    it('path is :moduleName/create', () => {
      expect(child.path).toBe(':moduleName/create')
    })

    it('name appends .create to routeNamePrefix', () => {
      expect(child.name).toBe(`${config.routeNamePrefix}.create`)
      expect(child.name).toBe('change-model.create')
    })

    it('lazy-loads create.vue', () => {
      expect(typeof child.component).toBe('function')
    })

    it('has transition_model breadcrumbKey in meta', () => {
      expect(child.meta.breadcrumbKey).toBe('transition_model')
    })
  })

  describe('edit child', () => {
    const child = routes[0].children[2]

    it('path includes :moduleName and :id params', () => {
      expect(child.path).toBe(':moduleName/edit/:id')
    })

    it('name appends .edit to routeNamePrefix', () => {
      expect(child.name).toBe(`${config.routeNamePrefix}.edit`)
      expect(child.name).toBe('change-model.edit')
    })

    it('lazy-loads edit.vue', () => {
      expect(typeof child.component).toBe('function')
    })

    it('has transition_model breadcrumbKey in meta', () => {
      expect(child.meta.breadcrumbKey).toBe('transition_model')
    })
  })
})

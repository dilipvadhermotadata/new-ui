import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'AutoTicketCreateMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'AutoTicketCreateList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'AutoTicketCreateCreate', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'AutoTicketCreateEdit', template: '<div />' } }))

import routes from '../auto-ticket-create-routes'
import config from '../config'

describe('auto-ticket-create-routes', () => {
  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  describe('parent route', () => {
    const parent = routes[0]

    it('uses config.routePrefix as path (no leading slash — admin child module)', () => {
      expect(parent.path).toBe(config.routePrefix)
      expect(parent.path).toBe('auto-ticket-create')
    })

    it('lazy-loads main.vue', () => {
      expect(typeof parent.component).toBe('function')
    })

    it('declares moduleName and breadcrumbKey in meta', () => {
      expect(parent.meta).toEqual({
        moduleName: 'auto-ticket-create',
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
      expect(child.name).toBe('admin.auto-ticket-create')
    })

    it('lazy-loads list.vue', () => {
      expect(typeof child.component).toBe('function')
    })

    it('declares incident_scheduler breadcrumb', () => {
      expect(child.meta).toEqual({ breadcrumbKey: 'incident_scheduler' })
    })
  })

  describe('create child', () => {
    const child = routes[0].children[1]

    it('uses path "create"', () => {
      expect(child.path).toBe('create')
    })

    it('appends .create to the routeNamePrefix', () => {
      expect(child.name).toBe('admin.auto-ticket-create.create')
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

    it('uses dynamic :id segment', () => {
      expect(child.path).toBe(':id')
    })

    it('appends .edit to the routeNamePrefix', () => {
      expect(child.name).toBe('admin.auto-ticket-create.edit')
    })

    it('lazy-loads edit.vue', () => {
      expect(typeof child.component).toBe('function')
    })

    it('has empty meta', () => {
      expect(child.meta).toEqual({})
    })
  })
})

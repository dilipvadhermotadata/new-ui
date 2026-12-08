/**
 * Test type: Unit (route config)
 * Covers: parent route shape, breadcrumbKey "automation", default + email-edit + sms-edit children.
 */
import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'EventNotificationsMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'EventNotificationsList', template: '<div />' } }))
vi.mock('../../email-notification/views/edit.vue', () => ({ default: { name: 'EmailNotificationEdit', template: '<div />' } }))
vi.mock('../components/sms-notification-edit.vue', () => ({ default: { name: 'SmsNotificationEdit', template: '<div />' } }))

import routes from '@modules/event-notifications/event-notifications-routes'

describe('Event Notifications Routes', () => {
  const parent = routes[0]

  it('exports a single parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent path uses configured prefix (no leading slash)', () => {
    expect(parent.path).toBe('event-notifications')
  })

  it('parent uses lazy-loaded component', () => {
    expect(typeof parent.component).toBe('function')
  })

  it('parent meta has moduleName + breadcrumbKey "automation"', () => {
    expect(parent.meta).toEqual({
      moduleName: 'event-notifications',
      breadcrumbKey: 'automation',
    })
  })

  it('defines three child routes', () => {
    expect(parent.children).toHaveLength(3)
  })

  it('list child has empty path + breadcrumbKey "event_notifications"', () => {
    const child = parent.children[0]
    expect(child.path).toBe('')
    expect(child.name).toBe('admin.event-notifications')
    expect(child.meta).toEqual({ breadcrumbKey: 'event_notifications' })
    expect(typeof child.component).toBe('function')
  })

  it('email-edit child uses :moduleName/:id and reuses email-notification edit view', () => {
    const child = parent.children[1]
    expect(child.path).toBe(':moduleName/:id')
    expect(child.name).toBe('admin.event-notifications.edit')
    expect(typeof child.component).toBe('function')
  })

  it('sms-edit child uses sms/:moduleName/:id', () => {
    const child = parent.children[2]
    expect(child.path).toBe('sms/:moduleName/:id')
    expect(child.name).toBe('admin.event-notifications.sms-edit')
    expect(typeof child.component).toBe('function')
  })

  it('all child route names are unique', () => {
    const names = parent.children.map((r) => r.name)
    expect(new Set(names).size).toBe(names.length)
  })

  describe('lazy component loaders', () => {
    it('parent component loader returns a Promise', () => {
      expect(parent.component()).toBeInstanceOf(Promise)
    })

    it('list child component loader returns a Promise', () => {
      expect(parent.children[0].component()).toBeInstanceOf(Promise)
    })

    it('email-edit child component loader returns a Promise', () => {
      expect(parent.children[1].component()).toBeInstanceOf(Promise)
    })

    it('sms-edit child component loader returns a Promise', () => {
      expect(parent.children[2].component()).toBeInstanceOf(Promise)
    })
  })
})

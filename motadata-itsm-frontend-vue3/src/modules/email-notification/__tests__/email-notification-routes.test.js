/**
 * Test type: Unit (route config)
 * Covers: parent route shape, breadcrumbKey, default + edit children.
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('@/modules/email-notification/views/main.vue', () => ({
  default: { name: 'MainView', template: '<div />' },
}))
vi.mock('@/modules/email-notification/views/list.vue', () => ({
  default: { name: 'ListView', template: '<div />' },
}))
vi.mock('@/modules/email-notification/views/edit.vue', () => ({
  default: { name: 'EditView', template: '<div />' },
}))

import routes from '@modules/email-notification/email-notification-routes'

describe('Email Notification Routes', () => {
  const parent = routes[0]

  it('exports a single parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent path uses configured prefix (no leading slash)', () => {
    expect(parent.path).toBe('email-notification')
  })

  it('parent uses lazy-loaded component', () => {
    expect(typeof parent.component).toBe('function')
  })

  it('parent meta carries moduleName and breadcrumbKey', () => {
    expect(parent.meta.moduleName).toBe('email-notification')
    expect(parent.meta.breadcrumbKey).toBe('email-notification')
  })

  it('defines two child routes', () => {
    expect(parent.children).toHaveLength(2)
  })

  it('list child uses default empty path with breadcrumbKey "email_notification"', () => {
    const child = parent.children[0]
    expect(child.path).toBe('')
    expect(child.name).toBe('admin.email-notification')
    expect(child.meta).toEqual({ breadcrumbKey: 'email_notification' })
    expect(typeof child.component).toBe('function')
  })

  it('edit child uses :moduleName/:id params', () => {
    const child = parent.children[1]
    expect(child.path).toBe(':moduleName/:id')
    expect(child.name).toBe('admin.email-notification.edit')
    expect(typeof child.component).toBe('function')
  })

  it('all child route names are unique', () => {
    const names = parent.children.map((r) => r.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it('parent component() resolves to the main view', async () => {
    const mod = await parent.component()
    expect(mod.default.name).toBe('MainView')
  })

  it('list child component() resolves to the list view', async () => {
    const mod = await parent.children[0].component()
    expect(mod.default.name).toBe('ListView')
  })

  it('edit child component() resolves to the edit view', async () => {
    const mod = await parent.children[1].component()
    expect(mod.default.name).toBe('EditView')
  })
})

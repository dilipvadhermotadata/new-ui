import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))

import EmailNotificationModule from '../email-notification.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'
import routes from '../email-notification-routes.js'

describe('EmailNotificationModule', () => {
  it('extends BaseModule', () => {
    expect(new EmailNotificationModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new EmailNotificationModule()
    expect(m.getName()).toBe('email-notification')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('email-notification-module')
    expect(m.getRoutePrefix()).toBe('email-notification')
    expect(m.getRouteNamePrefix()).toBe('admin.email-notification')
  })

  it('returns empty array from getRoutes (directRoutesAvailable: false)', () => {
    expect(new EmailNotificationModule().getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes (used by admin parent)', () => {
    const m = new EmailNotificationModule()
    expect(m.routes).toBe(routes)
    expect(Array.isArray(m.routes)).toBe(true)
  })

  it('builds named routes via getRoute with admin prefix', () => {
    const m = new EmailNotificationModule()
    expect(m.getRoute('edit')).toEqual({ name: 'admin.email-notification.edit' })
    expect(m.getRoute()).toEqual({ name: 'admin.email-notification' })
  })
})

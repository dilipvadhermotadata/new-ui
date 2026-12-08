import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))
vi.mock('../views/main.vue', () => ({
  default: { name: 'BusinessHoursMain', template: '<div />' },
}))
vi.mock('../views/list.vue', () => ({
  default: { name: 'BusinessHoursList', template: '<div />' },
}))
vi.mock('../views/create.vue', () => ({
  default: { name: 'BusinessHoursCreate', template: '<div />' },
}))
vi.mock('../views/edit.vue', () => ({
  default: { name: 'BusinessHoursEdit', template: '<div />' },
}))

import BusinessHoursModule from '../business-hours.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'
import routes from '../business-hours-routes.js'

describe('BusinessHoursModule', () => {
  it('extends BaseModule', () => {
    expect(new BusinessHoursModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the static config and exposes its identity', () => {
    const m = new BusinessHoursModule()
    expect(m.getName()).toBe('business-hours')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('business-hours-module')
    expect(m.getRoutePrefix()).toBe('business-hours')
    expect(m.getRouteNamePrefix()).toBe('admin.business-hours')
  })

  it('returns [] from getRoutes() because directRoutesAvailable is false', () => {
    const m = new BusinessHoursModule()
    expect(m.getRoutes()).toEqual([])
  })

  it('still keeps the raw routes array on the instance for admin-routes consumption', () => {
    const m = new BusinessHoursModule()
    expect(m.routes).toBe(routes)
    expect(m.routes).toHaveLength(1)
  })

  it('builds a route object via getRoute(name)', () => {
    const m = new BusinessHoursModule()
    expect(m.getRoute('create')).toEqual({ name: 'admin.business-hours.create' })
    expect(m.getRoute('')).toEqual({ name: 'admin.business-hours' })
  })

  it('forwards routeArgs through getRoute()', () => {
    const m = new BusinessHoursModule()
    expect(m.getRoute('edit', { params: { id: 7 } })).toEqual({
      name: 'admin.business-hours.edit',
      params: { id: 7 },
    })
  })
})

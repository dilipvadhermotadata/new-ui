import { describe, it, expect, vi } from 'vitest'

vi.mock('../calendar-routes', () => ({
  default: [
    {
      path: '/calendar',
      component: {},
      meta: { moduleName: 'calendar' },
      children: [{ path: '', name: 'calendar', component: {} }],
    },
  ],
}))

import CalendarModule from '../calendar'
import config from '../config'

describe('CalendarModule', () => {
  it('is a class that can be instantiated', () => {
    const mod = new CalendarModule()
    expect(mod).toBeInstanceOf(CalendarModule)
  })

  it('uses default config when none is provided', () => {
    const mod = new CalendarModule()
    expect(mod.getName()).toBe('calendar')
  })

  it('accepts custom config', () => {
    const customConfig = {
      name: 'custom-calendar',
      translationKey: 'custom-key',
      routePrefix: 'custom-cal',
      routeNamePrefix: 'custom-cal',
    }
    const mod = new CalendarModule(customConfig)
    expect(mod.getName()).toBe('custom-calendar')
  })

  it('has routes from calendar-routes', () => {
    const mod = new CalendarModule()
    const routes = mod.getRoutes()
    expect(routes).toBeDefined()
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  it('returns correct route prefix', () => {
    const mod = new CalendarModule()
    expect(mod.getRoutePrefix()).toBe(config.routePrefix)
  })

  it('returns correct route name prefix', () => {
    const mod = new CalendarModule()
    expect(mod.getRouteNamePrefix()).toBe(config.routeNamePrefix)
  })

  it('returns translation key', () => {
    const mod = new CalendarModule()
    expect(mod.getTranslationKey()).toBe(config.translationKey)
  })

  it('returns config object', () => {
    const mod = new CalendarModule()
    const c = mod.getConfig()
    expect(c.name).toBe('calendar')
    expect(c.routePrefix).toBe('calendar')
  })

  it('getRoute builds route name with prefix', () => {
    const mod = new CalendarModule()
    const route = mod.getRoute('view')
    expect(route.name).toBe('calendar.view')
  })

  it('getRoute without routeName returns just prefix', () => {
    const mod = new CalendarModule()
    const route = mod.getRoute('')
    expect(route.name).toBe('calendar')
  })

  it('getRoute passes through additional route args', () => {
    const mod = new CalendarModule()
    const route = mod.getRoute('detail', { params: { id: 1 } })
    expect(route).toEqual({
      name: 'calendar.detail',
      params: { id: 1 },
    })
  })
})

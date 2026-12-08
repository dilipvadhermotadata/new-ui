import { describe, it, expect } from 'vitest'
import BaseModule from '@/modules/baseModules'

describe('BaseModule.getRoutes() - directRoutesAvailable', () => {
  it('returns empty array when directRoutesAvailable is false', () => {
    const routes = [{ path: '/test' }]
    const mod = new BaseModule('mod', {
      routes,
      directRoutesAvailable: false,
    })
    expect(mod.getRoutes()).toEqual([])
  })

  it('returns routes when directRoutesAvailable is true', () => {
    const routes = [{ path: '/test' }]
    const mod = new BaseModule('mod', {
      routes,
      directRoutesAvailable: true,
    })
    expect(mod.getRoutes()).toEqual(routes)
  })

  it('returns routes when directRoutesAvailable is undefined', () => {
    const routes = [{ path: '/test' }]
    const mod = new BaseModule('mod', { routes })
    expect(mod.getRoutes()).toEqual(routes)
  })

  it('returns empty array when directRoutesAvailable is false even with routes defined', () => {
    const routes = [{ path: '/a' }, { path: '/b' }]
    const mod = new BaseModule('mod', {
      routes,
      directRoutesAvailable: false,
    })
    expect(mod.getRoutes()).toEqual([])
  })

  it('getRoute with undefined routeName returns prefix only', () => {
    const mod = new BaseModule('mod', { routeNamePrefix: 'prefix' })
    const route = mod.getRoute(undefined)
    expect(route).toEqual({ name: 'prefix' })
  })

  it('getRoute with null routeName returns prefix only', () => {
    const mod = new BaseModule('mod', { routeNamePrefix: 'prefix' })
    const route = mod.getRoute(null)
    expect(route).toEqual({ name: 'prefix' })
  })
})

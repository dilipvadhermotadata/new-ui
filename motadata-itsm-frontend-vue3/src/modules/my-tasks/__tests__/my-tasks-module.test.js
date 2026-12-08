import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))

import MyTasksModule from '../my-tasks.js'
import BaseModule from '../../baseModules'

describe('MyTasksModule', () => {
  it('extends BaseModule', () => {
    expect(new MyTasksModule()).toBeInstanceOf(BaseModule)
  })

  it('getName returns my-tasks', () => {
    expect(new MyTasksModule().getName()).toBe('my-tasks')
  })

  it('getTranslationKey returns my-tasks-module', () => {
    expect(new MyTasksModule().getTranslationKey()).toBe('my-tasks-module')
  })

  it('getRoutePrefix returns my-tasks', () => {
    expect(new MyTasksModule().getRoutePrefix()).toBe('my-tasks')
  })

  it('getRouteNamePrefix returns my-tasks', () => {
    expect(new MyTasksModule().getRouteNamePrefix()).toBe('my-tasks')
  })

  it('getConfig returns config object with name', () => {
    const config = new MyTasksModule().getConfig()
    expect(config).toHaveProperty('name', 'my-tasks')
  })

  it('getRoutes returns non-empty array (directRoutesAvailable true)', () => {
    const routes = new MyTasksModule().getRoutes()
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  it('getRoute with no name returns just the prefix route', () => {
    const route = new MyTasksModule().getRoute('')
    expect(route.name).toBe('my-tasks')
  })

  it('getRoute with a name appends it', () => {
    const route = new MyTasksModule().getRoute('create')
    expect(route.name).toBe('my-tasks.create')
  })

  it('module has routes property with array', () => {
    const mod = new MyTasksModule()
    expect(Array.isArray(mod.routes)).toBe(true)
  })
})

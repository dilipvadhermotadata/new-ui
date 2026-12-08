import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))

import RemoteDeploymentModule from '../remote-deployment.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'
import routes from '../remote-deployment-routes.js'

describe('RemoteDeploymentModule', () => {
  it('extends BaseModule', () => {
    expect(new RemoteDeploymentModule()).toBeInstanceOf(BaseModule)
  })

  it('exposes module identity via getters', () => {
    const m = new RemoteDeploymentModule()
    expect(m.getName()).toBe('remote-deployment')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('remote-deployment-module')
    expect(m.getRoutePrefix()).toBe('remote-deployment')
    expect(m.getRouteNamePrefix()).toBe('remote-deployment')
  })

  it('returns the routes array from getRoutes (directRoutesAvailable: true)', () => {
    const m = new RemoteDeploymentModule()
    expect(m.getRoutes()).toBe(routes)
  })

  it('keeps raw routes on this.routes', () => {
    const m = new RemoteDeploymentModule()
    expect(m.routes).toBe(routes)
  })

  it('builds named routes via getRoute()', () => {
    const m = new RemoteDeploymentModule()
    expect(m.getRoute('create')).toEqual({ name: 'remote-deployment.create' })
    expect(m.getRoute('edit')).toEqual({ name: 'remote-deployment.edit' })
    expect(m.getRoute('view')).toEqual({ name: 'remote-deployment.view' })
  })

  it('returns an empty-suffix route name when getRoute() called with no arg', () => {
    const m = new RemoteDeploymentModule()
    expect(m.getRoute()).toEqual({ name: 'remote-deployment' })
  })
})

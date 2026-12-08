import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))

import OsDeploymentModule from '../os-deployment.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'
import routes from '../os-deployment-routes.js'

describe('OsDeploymentModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('extends BaseModule', () => {
    const m = new OsDeploymentModule()
    expect(m).toBeInstanceOf(BaseModule)
  })

  it('getName() returns "os-deployment"', () => {
    const m = new OsDeploymentModule()
    expect(m.getName()).toBe('os-deployment')
  })

  it('getConfig() returns the config object', () => {
    const m = new OsDeploymentModule()
    expect(m.getConfig()).toBe(config)
  })

  it('getTranslationKey() returns "os-deployment-module"', () => {
    const m = new OsDeploymentModule()
    expect(m.getTranslationKey()).toBe('os-deployment-module')
  })

  it('getRoutePrefix() returns "os-deployment"', () => {
    const m = new OsDeploymentModule()
    expect(m.getRoutePrefix()).toBe('os-deployment')
  })

  it('getRouteNamePrefix() returns "os-deployment"', () => {
    const m = new OsDeploymentModule()
    expect(m.getRouteNamePrefix()).toBe('os-deployment')
  })

  it('getRoutes() returns [] because directRoutesAvailable is false', () => {
    const m = new OsDeploymentModule()
    expect(m.getRoutes()).toEqual([])
  })

  it('this.routes still holds the raw routes array', () => {
    const m = new OsDeploymentModule()
    expect(m.routes).toBe(routes)
    expect(Array.isArray(m.routes)).toBe(true)
  })

  it('getRoute("deployment-list") builds a prefixed route name', () => {
    const m = new OsDeploymentModule()
    expect(m.getRoute('deployment-list')).toEqual({
      name: 'os-deployment.deployment-list',
    })
  })

  it('getRoute("image-list") builds a prefixed route name', () => {
    const m = new OsDeploymentModule()
    expect(m.getRoute('image-list')).toEqual({
      name: 'os-deployment.image-list',
    })
  })

  it('getRoute("deployment-create") builds a prefixed route name', () => {
    const m = new OsDeploymentModule()
    expect(m.getRoute('deployment-create')).toEqual({
      name: 'os-deployment.deployment-create',
    })
  })
})

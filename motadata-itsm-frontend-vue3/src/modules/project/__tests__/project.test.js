import { describe, it, expect, vi } from 'vitest'

vi.mock('../project-routes', () => ({
  default: [{ path: '/project', name: 'project' }],
}))

import ProjectModule from '../project'
import config from '../config'
import routes from '../project-routes'
import BaseModule from '../../baseModules'

describe('ProjectModule', () => {
  it('extends BaseModule', () => {
    const mod = new ProjectModule()
    expect(mod).toBeInstanceOf(BaseModule)
  })

  it('uses "project" as module name', () => {
    const mod = new ProjectModule()
    expect(mod.getName()).toBe('project')
    expect(mod.getConfig()).toBe(config)
    expect(mod.getRoutePrefix()).toBe('project')
    expect(mod.getRouteNamePrefix()).toBe('project')
    expect(mod.getTranslationKey()).toBe('project-module')
  })

  it('attaches project-routes', () => {
    const mod = new ProjectModule()
    expect(mod.routes).toBe(routes)
    expect(mod.getRoutes()).toBe(routes)
  })

  it('getRoute composes names from the route name prefix', () => {
    const mod = new ProjectModule()
    expect(mod.getRoute('')).toEqual({ name: 'project' })
    expect(mod.getRoute('create')).toEqual({ name: 'project.create' })
    expect(mod.getRoute('view', { params: { id: 5 } })).toEqual({
      name: 'project.view',
      params: { id: 5 },
    })
  })
})

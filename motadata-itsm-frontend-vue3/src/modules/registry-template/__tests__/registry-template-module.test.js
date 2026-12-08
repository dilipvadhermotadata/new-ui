/**
 * Test type: Unit (module class)
 * Covers: RegistryTemplateModule class, getter methods, route exposure
 */
import { describe, it, expect } from 'vitest'

import RegistryTemplateModule from '../registry-template.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'
import routes from '../registry-template-routes.js'

describe('RegistryTemplateModule', () => {
  it('extends BaseModule', () => {
    expect(new RegistryTemplateModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new RegistryTemplateModule()
    expect(m.getName()).toBe('registry-template')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('registry-template-module')
    expect(m.getRoutePrefix()).toBe('registry-template')
    expect(m.getRouteNamePrefix()).toBe('admin.registry-template')
  })

  it('returns empty array from getRoutes (directRoutesAvailable: false)', () => {
    expect(new RegistryTemplateModule().getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes (used by admin parent)', () => {
    expect(new RegistryTemplateModule().routes).toBe(routes)
  })

  it('builds named routes via getRoute', () => {
    const m = new RegistryTemplateModule()
    expect(m.getRoute('list')).toEqual({ name: 'admin.registry-template.list' })
    expect(m.getRoute('create')).toEqual({ name: 'admin.registry-template.create' })
    expect(m.getRoute('edit')).toEqual({ name: 'admin.registry-template.edit' })
    expect(m.getRoute()).toEqual({ name: 'admin.registry-template' })
  })
})

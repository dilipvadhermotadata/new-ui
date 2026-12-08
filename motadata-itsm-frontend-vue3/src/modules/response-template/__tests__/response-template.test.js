import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({
  default: (loader) => loader,
}))

import ResponseTemplateModule from '../response-template.js'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../response-template-routes'

describe('ResponseTemplateModule', () => {
  it('extends BaseModule', () => {
    expect(new ResponseTemplateModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new ResponseTemplateModule()
    expect(m.getName()).toBe('response-template')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('response-template-module')
    expect(m.getRoutePrefix()).toBe('response-template')
    expect(m.getRouteNamePrefix()).toBe('admin.response-template')
  })

  it('returns empty array from getRoutes (directRoutesAvailable: false)', () => {
    const m = new ResponseTemplateModule()
    expect(m.getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes (used by admin parent)', () => {
    const m = new ResponseTemplateModule()
    expect(m.routes).toBe(routes)
    expect(Array.isArray(m.routes)).toBe(true)
  })

  it('builds named routes via getRoute with admin prefix', () => {
    const m = new ResponseTemplateModule()
    expect(m.getRoute('list')).toEqual({ name: 'admin.response-template.list' })
    expect(m.getRoute('create')).toEqual({ name: 'admin.response-template.create' })
    expect(m.getRoute('edit')).toEqual({ name: 'admin.response-template.edit' })
  })

  it('getRoute with no argument returns just the prefix route', () => {
    const m = new ResponseTemplateModule()
    expect(m.getRoute()).toEqual({ name: 'admin.response-template' })
  })

  it('getRoute passes through extra route args', () => {
    const m = new ResponseTemplateModule()
    const result = m.getRoute('edit', { params: { id: 99 } })
    expect(result).toEqual({ name: 'admin.response-template.edit', params: { id: 99 } })
  })

  it('getDependentTranslationKeys returns undefined (not set in config)', () => {
    const m = new ResponseTemplateModule()
    expect(m.getDependentTranslationKeys()).toBeUndefined()
  })

  it('isMergeDependentTranslationKeys returns undefined (not set in config)', () => {
    const m = new ResponseTemplateModule()
    expect(m.isMergeDependentTranslationKeys()).toBeUndefined()
  })

  it('creates independent instances on each instantiation', () => {
    const m1 = new ResponseTemplateModule()
    const m2 = new ResponseTemplateModule()
    expect(m1).not.toBe(m2)
    expect(m1.getName()).toBe(m2.getName())
  })
})

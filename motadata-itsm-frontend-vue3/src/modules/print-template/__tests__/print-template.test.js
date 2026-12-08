import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views to prevent EnvironmentTeardownError from unresolved dynamic imports
vi.mock('../views/main.vue', () => ({
  default: { name: 'PrintTemplateMain', template: '<div />' },
}))
vi.mock('../views/print-template-list.vue', () => ({
  default: { name: 'PrintTemplateList', template: '<div />' },
}))
vi.mock('../views/create.vue', () => ({
  default: { name: 'PrintTemplateCreate', template: '<div />' },
}))
vi.mock('../views/edit.vue', () => ({
  default: { name: 'PrintTemplateEdit', template: '<div />' },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import PrintTemplateModule from '../print-template.js'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../print-template-routes'

describe('PrintTemplateModule (print-template.js)', () => {
  it('is a class that can be instantiated', () => {
    const m = new PrintTemplateModule()
    expect(m).toBeDefined()
  })

  it('extends BaseModule', () => {
    expect(new PrintTemplateModule()).toBeInstanceOf(BaseModule)
  })

  it('has the correct name from config', () => {
    const m = new PrintTemplateModule()
    expect(m.getName()).toBe(config.name)
    expect(m.getName()).toBe('print-template')
  })

  it('stores the config', () => {
    const m = new PrintTemplateModule()
    expect(m.getConfig()).toBe(config)
  })

  it('has the correct translationKey', () => {
    const m = new PrintTemplateModule()
    expect(m.getTranslationKey()).toBe(config.translationKey)
    expect(m.getTranslationKey()).toBe('print-template-module')
  })

  it('has the correct routePrefix', () => {
    const m = new PrintTemplateModule()
    expect(m.getRoutePrefix()).toBe('print-template')
  })

  it('has the correct routeNamePrefix', () => {
    const m = new PrintTemplateModule()
    expect(m.getRouteNamePrefix()).toBe('admin.print-template')
  })

  it('assigns the imported routes to this.routes', () => {
    const m = new PrintTemplateModule()
    expect(m.routes).toBe(routes)
    expect(Array.isArray(m.routes)).toBe(true)
  })

  it('getRoutes() returns [] because directRoutesAvailable is false', () => {
    const m = new PrintTemplateModule()
    expect(m.getRoutes()).toEqual([])
  })

  it('builds a named route via getRoute with a sub-route', () => {
    const m = new PrintTemplateModule()
    expect(m.getRoute('list')).toEqual({ name: 'admin.print-template.list' })
  })

  it('builds the root route via getRoute with no argument', () => {
    const m = new PrintTemplateModule()
    expect(m.getRoute()).toEqual({ name: 'admin.print-template' })
  })

  it('builds a named route with extra args via getRoute', () => {
    const m = new PrintTemplateModule()
    const result = m.getRoute('edit', { params: { id: 5 } })
    expect(result).toEqual({ name: 'admin.print-template.edit', params: { id: 5 } })
  })

  it('getDependentTranslationKeys returns undefined (none configured)', () => {
    const m = new PrintTemplateModule()
    expect(m.getDependentTranslationKeys()).toBeUndefined()
  })

  it('isMergeDependentTranslationKeys returns undefined (not configured)', () => {
    const m = new PrintTemplateModule()
    expect(m.isMergeDependentTranslationKeys()).toBeUndefined()
  })

  it('creates independent instances on each instantiation', () => {
    const m1 = new PrintTemplateModule()
    const m2 = new PrintTemplateModule()
    expect(m1).not.toBe(m2)
    expect(m1.getName()).toBe(m2.getName())
  })
})

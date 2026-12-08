import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({
  default: (loader) => loader,
}))

import ChangeModelModule from '../change-model.js'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../change-model-routes'

describe('ChangeModelModule', () => {
  it('extends BaseModule', () => {
    expect(new ChangeModelModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new ChangeModelModule()
    expect(m.getName()).toBe('change-model')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('change-model-module')
    expect(m.getRoutePrefix()).toBe('change-model')
    expect(m.getRouteNamePrefix()).toBe('change-model')
  })

  it('returns empty array from getRoutes (directRoutesAvailable: false)', () => {
    const m = new ChangeModelModule()
    expect(m.getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes (used by admin parent)', () => {
    const m = new ChangeModelModule()
    expect(m.routes).toBe(routes)
    expect(Array.isArray(m.routes)).toBe(true)
  })

  it('builds named routes via getRoute', () => {
    const m = new ChangeModelModule()
    expect(m.getRoute('list')).toEqual({ name: 'change-model.list' })
    expect(m.getRoute('create')).toEqual({ name: 'change-model.create' })
    expect(m.getRoute('edit')).toEqual({ name: 'change-model.edit' })
  })

  it('getRoute with no argument returns just the prefix route', () => {
    const m = new ChangeModelModule()
    expect(m.getRoute()).toEqual({ name: 'change-model' })
  })

  it('getRoute passes through extra route args', () => {
    const m = new ChangeModelModule()
    const result = m.getRoute('edit', { params: { id: 42 } })
    expect(result).toEqual({ name: 'change-model.edit', params: { id: 42 } })
  })

  it('getDependentTranslationKeys returns undefined (not set in config)', () => {
    const m = new ChangeModelModule()
    expect(m.getDependentTranslationKeys()).toBeUndefined()
  })

  it('isMergeDependentTranslationKeys returns undefined (not set in config)', () => {
    const m = new ChangeModelModule()
    expect(m.isMergeDependentTranslationKeys()).toBeUndefined()
  })

  it('creates independent instances on each instantiation', () => {
    const m1 = new ChangeModelModule()
    const m2 = new ChangeModelModule()
    expect(m1).not.toBe(m2)
    expect(m1.getName()).toBe(m2.getName())
  })
})

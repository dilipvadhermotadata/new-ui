import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({
  default: (loader) => loader,
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn(() => ({ name: 'scenario' })),
  })),
}))

import ScenarioModule from '../scenario.js'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../scenario-routes'

describe('ScenarioModule', () => {
  it('extends BaseModule', () => {
    expect(new ScenarioModule()).toBeInstanceOf(BaseModule)
  })

  it('has correct name via getName()', () => {
    const m = new ScenarioModule()
    expect(m.getName()).toBe('scenario')
  })

  it('returns the config object via getConfig()', () => {
    const m = new ScenarioModule()
    expect(m.getConfig()).toBe(config)
  })

  it('has correct translationKey via getTranslationKey()', () => {
    const m = new ScenarioModule()
    expect(m.getTranslationKey()).toBe('scenario-module')
  })

  it('has correct routePrefix via getRoutePrefix()', () => {
    const m = new ScenarioModule()
    expect(m.getRoutePrefix()).toBe('scenario')
  })

  it('has correct routeNamePrefix via getRouteNamePrefix()', () => {
    const m = new ScenarioModule()
    expect(m.getRouteNamePrefix()).toBe('admin.scenario')
  })

  it('returns [] from getRoutes() because directRoutesAvailable is false', () => {
    const m = new ScenarioModule()
    expect(m.getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes', () => {
    const m = new ScenarioModule()
    expect(m.routes).toBe(routes)
    expect(Array.isArray(m.routes)).toBe(true)
  })

  it('builds named routes via getRoute with suffix', () => {
    const m = new ScenarioModule()
    expect(m.getRoute('create')).toEqual({ name: 'admin.scenario.create' })
  })

  it('builds base route via getRoute with no suffix', () => {
    const m = new ScenarioModule()
    expect(m.getRoute()).toEqual({ name: 'admin.scenario' })
  })

  it('accepts extra routeArgs in getRoute', () => {
    const m = new ScenarioModule()
    expect(m.getRoute('edit', { params: { id: 42 } })).toEqual({
      name: 'admin.scenario.edit',
      params: { id: 42 },
    })
  })

  it('getDependentTranslationKeys returns undefined (not set in config)', () => {
    const m = new ScenarioModule()
    expect(m.getDependentTranslationKeys()).toBeUndefined()
  })

  it('isMergeDependentTranslationKeys returns undefined (not set in config)', () => {
    const m = new ScenarioModule()
    expect(m.isMergeDependentTranslationKeys()).toBeUndefined()
  })
})

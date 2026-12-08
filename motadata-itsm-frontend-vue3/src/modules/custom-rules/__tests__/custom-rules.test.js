import { describe, it, expect, vi } from 'vitest'

vi.mock('../custom-rules-routes', () => ({
  default: [
    {
      path: 'custom-rules',
      component: {},
      meta: { moduleName: 'custom-rules' },
      children: [],
    },
  ],
}))

import CustomRulesModule from '../custom-rules'
import config from '../config'

describe('CustomRulesModule', () => {
  it('instantiates with no arguments', () => {
    const mod = new CustomRulesModule()
    expect(mod).toBeInstanceOf(CustomRulesModule)
  })

  it('uses config.name as the module name', () => {
    const mod = new CustomRulesModule()
    expect(mod.getName()).toBe('custom-rules')
  })

  it('attaches the imported routes array', () => {
    const mod = new CustomRulesModule()
    expect(Array.isArray(mod.routes)).toBe(true)
    expect(mod.routes).toHaveLength(1)
    expect(mod.routes[0].path).toBe('custom-rules')
  })

  it('returns empty routes from getRoutes() because directRoutesAvailable is false', () => {
    const mod = new CustomRulesModule()
    expect(mod.getRoutes()).toEqual([])
  })

  it('exposes the config route prefix', () => {
    const mod = new CustomRulesModule()
    expect(mod.getRoutePrefix()).toBe('custom-rules')
  })

  it('exposes the config route name prefix (same as routePrefix, no admin scope)', () => {
    const mod = new CustomRulesModule()
    expect(mod.getRouteNamePrefix()).toBe('custom-rules')
  })

  it('exposes the translation key', () => {
    const mod = new CustomRulesModule()
    expect(mod.getTranslationKey()).toBe(config.translationKey)
  })

  it('returns the full config object', () => {
    const mod = new CustomRulesModule()
    expect(mod.getConfig()).toBe(config)
  })

  it('builds prefixed route names with getRoute', () => {
    const mod = new CustomRulesModule()
    expect(mod.getRoute('').name).toBe('custom-rules')
    expect(mod.getRoute('list').name).toBe('custom-rules.list')
  })

  it('passes additional args through getRoute', () => {
    const mod = new CustomRulesModule()
    expect(mod.getRoute('', { query: { type: 'request' } })).toEqual({
      name: 'custom-rules',
      query: { type: 'request' },
    })
  })
})

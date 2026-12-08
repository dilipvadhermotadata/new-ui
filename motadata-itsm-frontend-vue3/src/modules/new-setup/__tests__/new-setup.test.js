import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock modulesStore to prevent circular dependency chain
vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    setCurrentModule: vi.fn(),
    getModuleRoute: vi.fn(),
  })),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
}))

import ProductSetupModule from '../new-setup'

describe('ProductSetupModule', () => {
  let module

  beforeEach(() => {
    module = new ProductSetupModule()
  })

  it('creates an instance with default config', () => {
    expect(module).toBeDefined()
  })

  it('has correct module name', () => {
    expect(module.getName()).toBe('product-setup')
  })

  it('has correct translation key', () => {
    expect(module.getTranslationKey()).toBe('product-setup-module')
  })

  it('has correct route prefix', () => {
    expect(module.getRoutePrefix()).toBe('setup')
  })

  it('has correct route name prefix', () => {
    expect(module.getRouteNamePrefix()).toBe('product-setup')
  })

  it('has routes assigned from new-setup-routes', () => {
    const routes = module.getRoutes()
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  it('returns routes since directRoutesAvailable is true', () => {
    expect(module.getRoutes().length).toBeGreaterThan(0)
  })

  it('accepts custom config', () => {
    const custom = new ProductSetupModule({
      name: 'custom-setup',
      routePrefix: 'custom',
      translationKey: 'custom-key',
      routeNamePrefix: 'custom-prefix',
      directRoutesAvailable: false,
    })
    expect(custom.getName()).toBe('custom-setup')
    expect(custom.getRoutePrefix()).toBe('custom')
    expect(custom.getRoutes()).toEqual([])
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Stub the view import so the routes file can resolve synchronously
vi.mock('@/modules/ai-management/views/main.vue', () => ({
  default: { name: 'ContainerStub', template: '<div/>' },
}))

import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../ai-studio-routes.js'
import AiStudioModule from '../ai-studio.js'

describe('ai-studio module class', () => {
  let m

  beforeEach(() => {
    vi.clearAllMocks()
    m = new AiStudioModule()
  })

  // ── Base inheritance & shape ─────────────────────────────────────────────
  it('extends BaseModule', () => {
    expect(m).toBeInstanceOf(BaseModule)
  })

  it('uses the config name as its module name', () => {
    expect(m.getName()).toBe('ai-studio')
    expect(m.getName()).toBe(config.name)
  })

  it('exposes the original config object via getConfig()', () => {
    expect(m.getConfig()).toBe(config)
  })

  it('stores the raw routes array on `this.routes` (not via constructor)', () => {
    // ai-studio.js assigns this.routes = routes AFTER super() runs,
    // so routes are not derived from config.routes (which is undefined)
    expect(m.routes).toBe(routes)
    expect(Array.isArray(m.routes)).toBe(true)
    expect(m.routes.length).toBeGreaterThan(0)
  })

  // ── Getter pattern (mandatory per skill) ─────────────────────────────────
  it('getTranslationKey() returns the shared ai-management key', () => {
    expect(m.getTranslationKey()).toBe('ai-management-module')
  })

  it('getRoutePrefix() returns "ai-studio"', () => {
    expect(m.getRoutePrefix()).toBe('ai-studio')
  })

  it('getRouteNamePrefix() returns "admin.ai-studio"', () => {
    expect(m.getRouteNamePrefix()).toBe('admin.ai-studio')
  })

  // ── directRoutesAvailable: false → getRoutes() returns [] ────────────────
  it('getRoutes() returns an empty array (admin child module)', () => {
    expect(m.getRoutes()).toEqual([])
  })

  it('getRoutes() does NOT leak the raw routes array', () => {
    // Parent owns mounting; this is the contract for directRoutesAvailable:false
    expect(m.getRoutes()).not.toBe(routes)
  })

  // ── getRoute() name composition ──────────────────────────────────────────
  it('getRoute() composes route names under admin.ai-studio', () => {
    expect(m.getRoute('create')).toEqual({ name: 'admin.ai-studio.create' })
    expect(m.getRoute('edit')).toEqual({ name: 'admin.ai-studio.edit' })
    expect(m.getRoute('view-team')).toEqual({ name: 'admin.ai-studio.view-team' })
  })

  it('getRoute() with no name returns the bare prefix', () => {
    expect(m.getRoute()).toEqual({ name: 'admin.ai-studio' })
  })

  it('getRoute() merges routeArgs into the result', () => {
    expect(m.getRoute('edit', { params: { id: 7 } })).toEqual({
      name: 'admin.ai-studio.edit',
      params: { id: 7 },
    })
  })

  it('getRoute() routeArgs.name does override the composed name (spread order)', () => {
    // The spread happens AFTER name is set in the object literal, so a name in
    // routeArgs WILL override. Document this so renames don't silently break.
    const r = m.getRoute('create', { name: 'spread-wins' })
    expect(r.name).toBe('spread-wins')
  })

  // ── Optional getters (delegate to config) ────────────────────────────────
  it('getDependentTranslationKeys() reflects config (undefined here)', () => {
    expect(m.getDependentTranslationKeys()).toBeUndefined()
  })

  it('isMergeDependentTranslationKeys() reflects config (undefined here)', () => {
    expect(m.isMergeDependentTranslationKeys()).toBeUndefined()
  })

  // ── Construction invariants ──────────────────────────────────────────────
  it('a fresh instance still returns [] from getRoutes()', () => {
    const m2 = new AiStudioModule()
    expect(m2.getRoutes()).toEqual([])
  })

  it('two instances share the same config + routes reference', () => {
    const m2 = new AiStudioModule()
    expect(m2.getConfig()).toBe(m.getConfig())
    expect(m2.routes).toBe(m.routes)
  })
})

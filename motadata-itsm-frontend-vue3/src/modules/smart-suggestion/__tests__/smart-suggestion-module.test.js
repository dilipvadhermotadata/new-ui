import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({
  default: (loader) => loader,
}))

import SmartSuggestionsModule from '../smart-suggestion.js'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../smart-suggestion-routes'

describe('SmartSuggestionsModule', () => {
  it('extends BaseModule', () => {
    expect(new SmartSuggestionsModule()).toBeInstanceOf(BaseModule)
  })

  it('exposes correct module identity via getters', () => {
    const m = new SmartSuggestionsModule()
    expect(m.getName()).toBe('smart-suggestions')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('smart-suggestions-module')
    expect(m.getRoutePrefix()).toBe('smart-suggestions')
    expect(m.getRouteNamePrefix()).toBe('admin.smart-suggestions')
  })

  it('returns [] from getRoutes (directRoutesAvailable: false)', () => {
    const m = new SmartSuggestionsModule()
    expect(m.getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes', () => {
    const m = new SmartSuggestionsModule()
    expect(m.routes).toBe(routes)
    expect(Array.isArray(m.routes)).toBe(true)
    expect(m.routes.length).toBeGreaterThan(0)
  })

  it('builds named routes via getRoute', () => {
    const m = new SmartSuggestionsModule()
    expect(m.getRoute('list')).toEqual({ name: 'admin.smart-suggestions.list' })
    expect(m.getRoute()).toEqual({ name: 'admin.smart-suggestions' })
  })
})

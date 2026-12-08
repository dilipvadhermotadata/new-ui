import { describe, it, expect } from 'vitest'

vi.mock('@router/lazy-loader', () => ({
  default: (loader) => loader,
}))
vi.mock('../views/main.vue', () => ({
  default: { name: 'KnowledgeMain', template: '<div />' },
}))

import { vi } from 'vitest'
import KnowledgeModule from '../knowledge'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../knowledge-routes'

describe('KnowledgeModule', () => {
  it('extends BaseModule', () => {
    expect(new KnowledgeModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config when constructed with no args', () => {
    const m = new KnowledgeModule()
    expect(m.getName()).toBe('knowledge')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('knowledge-module')
    expect(m.getRoutePrefix()).toBe('knowledge')
    expect(m.getRouteNamePrefix()).toBe('knowledge')
  })

  it('accepts a custom config and uses its name', () => {
    const custom = { ...config, name: 'kb-custom' }
    const m = new KnowledgeModule(custom)
    expect(m.getName()).toBe('kb-custom')
    expect(m.getConfig()).toBe(custom)
  })

  it('exposes the routes array (directRoutesAvailable: true)', () => {
    const m = new KnowledgeModule()
    expect(m.getRoutes()).toBe(routes)
    expect(m.getRoutes()).toHaveLength(1)
  })
})

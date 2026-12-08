import { describe, it, expect, vi } from 'vitest'

vi.mock('../../baseModules', () => ({
  default: class BaseModule {
    constructor(name, config) {
      this.name = name
      this.config = config
    }
  },
}))
vi.mock('@/modules/ai-management/views/main.vue', () => ({
  default: { name: 'ContainerStub', template: '<div/>' },
}))

import AiKnowledgeModule from '../ai-knowledge'

describe('ai-knowledge module', () => {
  it('instantiates with the module name from config', () => {
    const m = new AiKnowledgeModule()
    expect(m.name).toBe('ai-knowledge')
  })

  it('attaches routes from the routes file', () => {
    const m = new AiKnowledgeModule()
    expect(Array.isArray(m.routes)).toBe(true)
    expect(m.routes.length).toBeGreaterThan(0)
  })

  it('overrides getRoutes() to return [] (parent module owns mounting)', () => {
    const m = new AiKnowledgeModule()
    expect(m.getRoutes()).toEqual([])
  })
})

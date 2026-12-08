import { describe, it, expect, vi } from 'vitest'

vi.mock('../../baseModules', () => ({
  default: class BaseModule {
    constructor(name, config) {
      this.name = name
      this.config = config
    }
  },
}))
vi.mock('../views/main.vue', () => ({
  default: { name: 'MainStub', template: '<div/>' },
}))
vi.mock('../views/support-console.vue', () => ({
  default: { name: 'SupportConsoleStub', template: '<div/>' },
}))

import SupportConsoleModule from '../support-console'

describe('support-console module', () => {
  it('instantiates with the module name from config', () => {
    const m = new SupportConsoleModule()
    expect(m.name).toBe('support-console')
  })

  it('attaches routes from the routes file', () => {
    const m = new SupportConsoleModule()
    expect(Array.isArray(m.routes)).toBe(true)
    expect(m.routes.length).toBeGreaterThan(0)
  })

  it('extends BaseModule with config attached', () => {
    const m = new SupportConsoleModule()
    expect(m.config).toBeDefined()
    expect(m.config.name).toBe('support-console')
  })
})

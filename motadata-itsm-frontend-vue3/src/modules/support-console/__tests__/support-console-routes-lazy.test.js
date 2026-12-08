import { describe, it, expect, vi } from 'vitest'

vi.mock('../views/main.vue', () => ({ default: { name: 'MainStub', template: '<div/>' } }))
vi.mock('../views/support-console.vue', () => ({
  default: { name: 'SupportConsoleStub', template: '<div/>' },
}))

import routes from '../support-console-routes'

describe('support-console-routes lazy loaders', () => {
  it('resolves the container to the main view', async () => {
    expect((await routes[0].component()).default.name).toBe('MainStub')
  })

  it('resolves the child to the support console view', async () => {
    expect((await routes[0].children[0].component()).default.name).toBe('SupportConsoleStub')
  })
})

import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({
  default: (loader) => loader,
}))
vi.mock('../../views/main.vue', () => ({
  default: { name: 'ContractsMain', template: '<div />' },
}))

import ContractsModule from '../../contracts'
import BaseModule from '../../../baseModules'
import config from '../../config'
import routes from '../../contract-routes'

describe('ContractsModule', () => {
  it('extends BaseModule', () => {
    expect(new ContractsModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new ContractsModule()
    expect(m.getName()).toBe('contract')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('contracts-module')
    expect(m.getRoutePrefix()).toBe('contract')
    expect(m.getRouteNamePrefix()).toBe('contract')
  })

  it('exposes the routes array (directRoutesAvailable: true)', () => {
    const m = new ContractsModule()
    expect(m.getRoutes()).toBe(routes)
    expect(Array.isArray(m.getRoutes())).toBe(true)
    expect(m.getRoutes().length).toBeGreaterThan(0)
  })

  it('builds named routes via getRoute', () => {
    const m = new ContractsModule()
    expect(m.getRoute('list')).toEqual({ name: 'contract.list' })
    expect(m.getRoute()).toEqual({ name: 'contract' })
    expect(m.getRoute('detail', { params: { id: 5 } })).toEqual({
      name: 'contract.detail',
      params: { id: 5 },
    })
  })
})

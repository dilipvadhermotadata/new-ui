import { describe, it, expect } from 'vitest'

import ContractManagementModule from '../contract-management.js'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../contract-management-routes'

describe('ContractManagementModule', () => {
  it('extends BaseModule', () => {
    expect(new ContractManagementModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new ContractManagementModule()
    expect(m.getName()).toBe('contract-management')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('contract-management-module')
    expect(m.getRoutePrefix()).toBe('contract-management')
    expect(m.getRouteNamePrefix()).toBe('admin.contract-management')
  })

  it('returns empty array from getRoutes (directRoutesAvailable: false)', () => {
    expect(new ContractManagementModule().getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes (used by admin parent)', () => {
    expect(new ContractManagementModule().routes).toBe(routes)
  })

  it('builds named routes via getRoute', () => {
    expect(new ContractManagementModule().getRoute('list')).toEqual({
      name: 'admin.contract-management.list',
    })
  })
})

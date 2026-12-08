import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({
  default: (loader) => loader,
}))

import WorkflowDefinitionModule from '../workflow-definition.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'
import routes from '../workflow-definition-routes.js'

describe('WorkflowDefinitionModule', () => {
  it('extends BaseModule', () => {
    expect(new WorkflowDefinitionModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new WorkflowDefinitionModule()
    expect(m.getName()).toBe('workflow-definition')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('workflow-module')
    expect(m.getRoutePrefix()).toBe('workflow-definition')
    expect(m.getRouteNamePrefix()).toBe('admin.workflow-definition')
  })

  it('returns empty array from getRoutes (directRoutesAvailable: false)', () => {
    const m = new WorkflowDefinitionModule()
    expect(m.getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes (used by admin parent)', () => {
    const m = new WorkflowDefinitionModule()
    expect(m.routes).toBe(routes)
    expect(Array.isArray(m.routes)).toBe(true)
  })

  it('builds named routes via getRoute with admin prefix', () => {
    const m = new WorkflowDefinitionModule()
    expect(m.getRoute('create')).toEqual({ name: 'admin.workflow-definition.create' })
    expect(m.getRoute()).toEqual({ name: 'admin.workflow-definition' })
  })
})

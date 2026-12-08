import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({
  default: (loader) => loader,
}))

import AdvancedWorkflowModule from '../advanced-workflow.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'
import routes from '../advanced-workflow-routes.js'

describe('AdvancedWorkflowModule', () => {
  it('extends BaseModule', () => {
    expect(new AdvancedWorkflowModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new AdvancedWorkflowModule()
    expect(m.getName()).toBe('advanced-workflow')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('advance-workflow-module')
    expect(m.getRoutePrefix()).toBe('workflow')
    expect(m.getRouteNamePrefix()).toBe('admin.advanced-workflow')
  })

  it('returns empty array from getRoutes (directRoutesAvailable: false)', () => {
    const m = new AdvancedWorkflowModule()
    expect(m.getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes (used by admin parent)', () => {
    const m = new AdvancedWorkflowModule()
    expect(m.routes).toBe(routes)
    expect(Array.isArray(m.routes)).toBe(true)
  })

  it('builds named routes via getRoute with admin prefix', () => {
    const m = new AdvancedWorkflowModule()
    expect(m.getRoute('create')).toEqual({ name: 'admin.advanced-workflow.create' })
    expect(m.getRoute()).toEqual({ name: 'admin.advanced-workflow' })
  })
})

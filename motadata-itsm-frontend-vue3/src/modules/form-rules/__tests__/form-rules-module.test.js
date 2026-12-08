import { describe, it, expect, vi } from 'vitest'
import BaseModule from '../../baseModules'

vi.mock('../form-rules-routes.js', () => ({
  default: [
    {
      path: 'form-rules',
      component: () => Promise.resolve({ template: '<div />' }),
      meta: { moduleName: 'form-rules' },
      children: [],
    },
  ],
}))

import FormRulesModule from '../form-rules.js'

describe('FormRulesModule', () => {
  const mod = new FormRulesModule()

  it('is an instance of BaseModule', () => {
    expect(mod).toBeInstanceOf(BaseModule)
  })

  it('getName returns form-rules', () => {
    expect(mod.getName()).toBe('form-rules')
  })

  it('getConfig returns config object', () => {
    const cfg = mod.getConfig()
    expect(cfg).toMatchObject({ name: 'form-rules' })
  })

  it('getTranslationKey returns form-rules-module', () => {
    expect(mod.getTranslationKey()).toBe('form-rules-module')
  })

  it('getRoutePrefix returns form-rules', () => {
    expect(mod.getRoutePrefix()).toBe('form-rules')
  })

  it('getRouteNamePrefix returns admin.form-rules', () => {
    expect(mod.getRouteNamePrefix()).toBe('admin.form-rules')
  })

  it('directRoutesAvailable is false — getRoutes returns empty array', () => {
    expect(mod.getRoutes()).toEqual([])
  })

  it('this.routes still holds the raw routes array', () => {
    expect(Array.isArray(mod.routes)).toBe(true)
    expect(mod.routes.length).toBeGreaterThan(0)
  })

  it('getRoute builds named route without suffix', () => {
    const route = mod.getRoute('list')
    expect(route).toMatchObject({ name: 'admin.form-rules.list' })
  })

  it('getRoute builds named route with additional args', () => {
    const route = mod.getRoute('edit', { params: { id: 5 } })
    expect(route).toMatchObject({ name: 'admin.form-rules.edit', params: { id: 5 } })
  })
})

import { describe, it, expect, vi } from 'vitest'

vi.mock('../import-csv-batch-routes', () => ({
  default: [
    { path: '/csv-batch/:moduleName', component: 'MockMainComponent' },
  ],
}))

import ImportCsvBatchModule from '../import-csv-batch'

describe('ImportCsvBatchModule', () => {
  let module

  beforeEach(() => {
    module = new ImportCsvBatchModule()
  })

  it('creates an instance', () => {
    expect(module).toBeDefined()
  })

  it('has name set to import-csv-batch', () => {
    expect(module.getName()).toBe('import-csv-batch')
  })

  it('stores config from config.js', () => {
    const config = module.getConfig()
    expect(config.name).toBe('import-csv-batch')
    expect(config.translationKey).toBe('import-csv-batch-module')
    expect(config.routePrefix).toBe('csv-batch')
    expect(config.routeNamePrefix).toBe('csv-batch')
    expect(config.directRoutesAvailable).toBe(true)
  })

  it('has routes from import-csv-batch-routes', () => {
    const routes = module.getRoutes()
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  it('returns translation key', () => {
    expect(module.getTranslationKey()).toBe('import-csv-batch-module')
  })

  it('returns route prefix', () => {
    expect(module.getRoutePrefix()).toBe('csv-batch')
  })

  it('returns route name prefix', () => {
    expect(module.getRouteNamePrefix()).toBe('csv-batch')
  })

  it('generates route with name suffix', () => {
    const route = module.getRoute('detail', { params: { id: 1 } })
    expect(route).toEqual({
      name: 'csv-batch.detail',
      params: { id: 1 },
    })
  })

  it('generates route without name suffix', () => {
    const route = module.getRoute('')
    expect(route).toEqual({ name: 'csv-batch' })
  })
})

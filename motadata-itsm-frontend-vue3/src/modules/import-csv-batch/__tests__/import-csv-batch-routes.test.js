import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'ImportCsvBatchMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'ImportCsvBatchList', template: '<div />' } }))
vi.mock('../views/detail.vue', () => ({ default: { name: 'ImportCsvBatchDetail', template: '<div />' } }))

import routes from '../import-csv-batch-routes'

describe('import-csv-batch routes', () => {
  const parent = routes[0]

  it('exports a single parent route', () => {
    expect(routes).toHaveLength(1)
  })

  it('parent path uses the configured prefix and :moduleName param', () => {
    expect(parent.path).toBe('/csv-batch/:moduleName')
  })

  it('parent meta carries the moduleName', () => {
    expect(parent.meta.moduleName).toBe('import-csv-batch')
  })

  it('parent component is lazy-loaded', () => {
    expect(typeof parent.component).toBe('function')
  })

  it('has a single index child route named csv-batch', () => {
    expect(parent.children).toHaveLength(1)
    expect(parent.children[0]).toMatchObject({
      path: '',
      name: 'csv-batch',
    })
    expect(typeof parent.children[0].component).toBe('function')
  })
})

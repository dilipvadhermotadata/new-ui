import { describe, it, expect } from 'vitest'
import config from '../config'

describe('import-csv-batch config', () => {
  it('exports a config object', () => {
    expect(config).toBeDefined()
    expect(typeof config).toBe('object')
  })

  it('has name set to import-csv-batch', () => {
    expect(config.name).toBe('import-csv-batch')
  })

  it('has translationKey set to import-csv-batch-module', () => {
    expect(config.translationKey).toBe('import-csv-batch-module')
  })

  it('has routePrefix set to csv-batch', () => {
    expect(config.routePrefix).toBe('csv-batch')
  })

  it('has routeNamePrefix set to csv-batch', () => {
    expect(config.routeNamePrefix).toBe('csv-batch')
  })

  it('has directRoutesAvailable set to true', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })

  it('contains exactly the expected keys', () => {
    const keys = Object.keys(config).sort()
    expect(keys).toEqual([
      'directRoutesAvailable',
      'name',
      'routeNamePrefix',
      'routePrefix',
      'translationKey',
    ])
  })
})

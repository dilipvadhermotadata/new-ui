import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
}))

import config from '../config'

describe('advanced-workflow config (available modules)', () => {
  it('exports a config object', () => {
    expect(config).toBeDefined()
    expect(typeof config).toBe('object')
  })

  it('has a name property', () => {
    expect(config.name).toBe('advanced-workflow')
  })

  it('has a translationKey', () => {
    expect(config.translationKey).toBe('advance-workflow-module')
  })

  it('has routePrefix', () => {
    expect(config.routePrefix).toBe('workflow')
  })

  it('has routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.advanced-workflow')
  })

  it('directRoutesAvailable is false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})

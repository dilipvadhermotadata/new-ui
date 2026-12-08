import { describe, it, expect } from 'vitest'
import config from '../config'

describe('integration config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('integration')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('integration-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('integration')
  })

  it('has correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.integration')
  })

  it('has directRoutesAvailable set to false (admin child module)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})

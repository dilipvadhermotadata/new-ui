import { describe, it, expect } from 'vitest'
import config from '../config'

describe('smart-suggestion config', () => {
  it('has correct name', () => {
    expect(config.name).toBe('smart-suggestions')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('smart-suggestions-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('smart-suggestions')
  })

  it('has correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.smart-suggestions')
  })

  it('has directRoutesAvailable: false (admin child module)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})

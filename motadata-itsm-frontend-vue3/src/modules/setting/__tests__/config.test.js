import { describe, it, expect } from 'vitest'
import config from '../config'

describe('setting config', () => {
  it('has correct name', () => {
    expect(config.name).toBe('setting')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('admin-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('setting')
  })

  it('has correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('setting')
  })

  it('does not have directRoutesAvailable property', () => {
    // setting module does not set directRoutesAvailable
    expect(config.directRoutesAvailable).toBeUndefined()
  })
})

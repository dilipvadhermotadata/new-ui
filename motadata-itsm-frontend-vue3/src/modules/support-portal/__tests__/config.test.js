import { describe, it, expect } from 'vitest'
import config from '../config'

describe('support-portal/config', () => {
  it('exports an object with correct name', () => {
    expect(config.name).toBe('support-portal')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('support-portal-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('support-portal')
  })

  it('has correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('support-portal')
  })

  it('has directRoutesAvailable set to true', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })

  it('exports exactly the expected keys', () => {
    expect(Object.keys(config).sort()).toEqual([
      'directRoutesAvailable',
      'name',
      'routeNamePrefix',
      'routePrefix',
      'translationKey',
    ])
  })
})

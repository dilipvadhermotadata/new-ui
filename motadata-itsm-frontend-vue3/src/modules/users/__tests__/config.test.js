/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of users module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/users/config'

describe('Users Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('users')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('users-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('users')
  })

  it('has admin-prefixed routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.users')
  })

  it('has directRoutesAvailable disabled (admin child module)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('exports all required keys', () => {
    expect(Object.keys(config)).toEqual(
      expect.arrayContaining([
        'name',
        'translationKey',
        'routePrefix',
        'routeNamePrefix',
        'directRoutesAvailable',
      ])
    )
  })
})

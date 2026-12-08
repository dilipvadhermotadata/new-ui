/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of ai-management module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/ai-management/config'

describe('AI Management Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('ai-management')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('ai-management-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('ai')
  })

  it('has admin-prefixed routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.ai-management')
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

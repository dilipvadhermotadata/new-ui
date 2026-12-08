/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of advanced-workflow module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/advanced-workflow/config'

describe('Advanced Workflow Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('advanced-workflow')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('advance-workflow-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('workflow')
  })

  it('has admin-prefixed routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.advanced-workflow')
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

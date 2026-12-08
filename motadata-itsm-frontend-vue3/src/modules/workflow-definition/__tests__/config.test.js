/**
 * Test type: Unit (static config)
 * Covers: shape and required keys of workflow-definition module config.js
 */
import { describe, it, expect } from 'vitest'
import config from '@modules/workflow-definition/config'

describe('Workflow Definition Module Config', () => {
  it('has correct module name', () => {
    expect(config.name).toBe('workflow-definition')
  })

  it('has correct translationKey', () => {
    expect(config.translationKey).toBe('workflow-module')
  })

  it('has correct routePrefix', () => {
    expect(config.routePrefix).toBe('workflow-definition')
  })

  it('has admin-prefixed routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.workflow-definition')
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

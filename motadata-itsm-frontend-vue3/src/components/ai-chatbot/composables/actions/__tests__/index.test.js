import { describe, it, expect } from 'vitest'
import * as barrel from '../index'

describe('composables/actions/index barrel', () => {
  it('re-exports createEventHandlers', () => {
    expect(typeof barrel.createEventHandlers).toBe('function')
  })

  it('re-exports createSessionActions', () => {
    expect(typeof barrel.createSessionActions).toBe('function')
  })

  it('does not leak unexpected exports', () => {
    const exported = Object.keys(barrel).sort()
    expect(exported).toEqual(['createEventHandlers', 'createSessionActions'])
  })
})

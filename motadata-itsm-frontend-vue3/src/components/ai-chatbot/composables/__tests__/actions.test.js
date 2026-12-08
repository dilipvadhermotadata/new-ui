import { describe, it, expect } from 'vitest'
import { createEventHandlers } from '../actions/eventHandlers'
import { createSessionActions } from '../actions/sessionActions'

describe('actions/index re-exports', () => {
  it('exports createEventHandlers', () => {
    expect(typeof createEventHandlers).toBe('function')
  })

  it('exports createSessionActions', () => {
    expect(typeof createSessionActions).toBe('function')
  })
})

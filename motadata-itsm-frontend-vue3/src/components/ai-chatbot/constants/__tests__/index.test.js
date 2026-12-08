import { describe, it, expect } from 'vitest'
import {
  ANIMATIONS,
  FLOATING_BUTTON,
  CHAT_WINDOW,
  MESSAGE_LIMITS,
  AI_CHAT_INJECTION_KEY,
  DEFAULT_CONFIG,
  DEFAULT_AGENT_ID,
} from '../index'

describe('constants/index re-exports', () => {
  it('re-exports ui constants', () => {
    expect(ANIMATIONS).toBeDefined()
    expect(FLOATING_BUTTON).toBeDefined()
    expect(CHAT_WINDOW).toBeDefined()
    expect(MESSAGE_LIMITS).toBeDefined()
  })

  it('re-exports config constants', () => {
    expect(AI_CHAT_INJECTION_KEY).toBeDefined()
    expect(DEFAULT_CONFIG).toBeDefined()
    expect(DEFAULT_AGENT_ID).toBeDefined()
  })
})

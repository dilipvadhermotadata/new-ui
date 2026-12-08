import { describe, it, expect } from 'vitest'
import { AI_CHAT_INJECTION_KEY, DEFAULT_CONFIG, DEFAULT_AGENT_ID } from '../config'

describe('config constants', () => {
  it('exports AI_CHAT_INJECTION_KEY as a Symbol', () => {
    expect(typeof AI_CHAT_INJECTION_KEY).toBe('symbol')
    expect(AI_CHAT_INJECTION_KEY.toString()).toContain('ai-chat')
  })

  it('exports DEFAULT_CONFIG with expected keys', () => {
    expect(DEFAULT_CONFIG).toHaveProperty('maxMessages', 100)
    expect(DEFAULT_CONFIG).toHaveProperty('autoScroll', true)
    expect(DEFAULT_CONFIG).toHaveProperty('showTimestamps', true)
    expect(DEFAULT_CONFIG).toHaveProperty('showToolCalls', true)
    expect(DEFAULT_CONFIG).toHaveProperty('enableMarkdown', true)
  })

  it('exports DEFAULT_AGENT_ID as a string', () => {
    expect(typeof DEFAULT_AGENT_ID).toBe('string')
    expect(DEFAULT_AGENT_ID.length).toBeGreaterThan(0)
  })
})

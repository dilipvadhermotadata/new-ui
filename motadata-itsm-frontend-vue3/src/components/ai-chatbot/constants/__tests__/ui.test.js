import { describe, it, expect } from 'vitest'
import { ANIMATIONS, FLOATING_BUTTON, CHAT_WINDOW, MESSAGE_LIMITS } from '../ui'

describe('ui constants', () => {
  it('exports ANIMATIONS with numeric durations', () => {
    expect(ANIMATIONS.chatWindowOpen).toBe(300)
    expect(ANIMATIONS.messageAppear).toBe(200)
    expect(ANIMATIONS.typingIndicator).toBe(150)
  })

  it('exports FLOATING_BUTTON with size and margin', () => {
    expect(FLOATING_BUTTON.size).toBe(56)
    expect(FLOATING_BUTTON.margin).toBe(24)
    expect(FLOATING_BUTTON.defaultPosition).toEqual({ x: null, y: null })
  })

  it('exports CHAT_WINDOW dimensions', () => {
    expect(CHAT_WINDOW.width).toBe(500)
    expect(CHAT_WINDOW.height).toBe(700)
    expect(CHAT_WINDOW.minWidth).toBe(320)
    expect(CHAT_WINDOW.minHeight).toBe(400)
    expect(CHAT_WINDOW.maxWidth).toBe(600)
    expect(CHAT_WINDOW.maxHeight).toBe(800)
  })

  it('exports MESSAGE_LIMITS', () => {
    expect(MESSAGE_LIMITS.maxLength).toBe(4000)
    expect(MESSAGE_LIMITS.maxHistoryForAPI).toBe(50)
  })
})

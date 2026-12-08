import { describe, it, expect } from 'vitest'
import { keyEvents } from '@utils/keyevents'

describe('keyevents', () => {
  it('exports a keyEvents object', () => {
    expect(keyEvents).toBeDefined()
    expect(typeof keyEvents).toBe('object')
  })

  it('has KEYDOWN event', () => {
    expect(keyEvents.KEYDOWN).toBe('keydown')
  })

  it('has ENTER key', () => {
    expect(keyEvents.ENTER).toBe('Enter')
  })

  it('has SPACE key', () => {
    expect(keyEvents.SPACE).toBe(' ')
  })

  it('has ESCAPE key', () => {
    expect(keyEvents.ESCAPE).toBe('Escape')
  })

  it('has arrow keys', () => {
    expect(keyEvents.ARROW_LEFT).toBe('ArrowLeft')
    expect(keyEvents.ARROW_RIGHT).toBe('ArrowRight')
    expect(keyEvents.ARROW_UP).toBe('ArrowUp')
    expect(keyEvents.ARROW_DOWN).toBe('ArrowDown')
  })

  it('has all expected keys', () => {
    const expectedKeys = ['KEYDOWN', 'ENTER', 'SPACE', 'ESCAPE', 'ARROW_LEFT', 'ARROW_RIGHT', 'ARROW_UP', 'ARROW_DOWN']
    expectedKeys.forEach((key) => {
      expect(keyEvents).toHaveProperty(key)
    })
  })
})

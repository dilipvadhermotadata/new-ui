import { describe, it, expect } from 'vitest'
import { emojis } from '@utils/emojis'

describe('emojis', () => {
  it('exports an emojis object', () => {
    expect(emojis).toBeDefined()
    expect(typeof emojis).toBe('object')
  })

  it('has People category', () => {
    expect(emojis).toHaveProperty('People')
    expect(typeof emojis.People).toBe('object')
  })

  it('People category has emoji entries', () => {
    const keys = Object.keys(emojis.People)
    expect(keys.length).toBeGreaterThan(0)
  })

  it('emoji values are strings', () => {
    Object.values(emojis.People).forEach((emoji) => {
      expect(typeof emoji).toBe('string')
    })
  })

  it('has common emoji names', () => {
    expect(emojis.People).toHaveProperty('smile')
    expect(emojis.People).toHaveProperty('smiley')
    expect(emojis.People).toHaveProperty('grinning')
  })
})

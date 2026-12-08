import { describe, it, expect } from 'vitest'
import { chatUserName } from '../utils'

describe('utils', () => {
  describe('chatUserName', () => {
    it('returns empty string for falsy name', () => {
      expect(chatUserName(null, {})).toBe('')
      expect(chatUserName(undefined, {})).toBe('')
      expect(chatUserName('', {})).toBe('')
    })

    it('returns the original name when chatConfig has no userFirstNameOnly', () => {
      expect(chatUserName('John Doe', {})).toBe('John Doe')
    })

    it('returns the original name when userFirstNameOnly is false', () => {
      expect(chatUserName('John Doe', { userFirstNameOnly: false })).toBe('John Doe')
    })

    it('returns only the first name when userFirstNameOnly is true', () => {
      expect(chatUserName('John Doe', { userFirstNameOnly: true })).toBe('John')
    })

    it('preserves casing', () => {
      expect(chatUserName('HELLO', {})).toBe('HELLO')
    })
  })
})

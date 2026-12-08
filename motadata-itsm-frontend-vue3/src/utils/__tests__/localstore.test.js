// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { localStoreSupport, setItem, getItem, removeItem } from '@utils/localstore'

describe('localstore utilities', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('localStoreSupport', () => {
    it('returns true when localStorage is available', () => {
      expect(localStoreSupport()).toBe(true)
    })
  })

  describe('setItem', () => {
    it('stores a string value', () => {
      setItem('key', 'value')
      expect(localStorage.getItem('key')).toBe('value')
    })

    it('stores a numeric value as string', () => {
      setItem('num', 42)
      expect(localStorage.getItem('num')).toBe('42')
    })
  })

  describe('getItem', () => {
    it('retrieves a stored string value', () => {
      localStorage.setItem('key', 'hello')
      expect(getItem('key')).toBe('hello')
    })

    it('converts "true" string to boolean true', () => {
      localStorage.setItem('flag', 'true')
      expect(getItem('flag')).toBe(true)
    })

    it('converts "false" string to boolean false', () => {
      localStorage.setItem('flag', 'false')
      expect(getItem('flag')).toBe(false)
    })

    it('returns null for non-existent key', () => {
      expect(getItem('nonexistent')).toBeNull()
    })

    it('returns regular string values as-is', () => {
      localStorage.setItem('name', 'admin')
      expect(getItem('name')).toBe('admin')
    })
  })

  describe('removeItem', () => {
    it('removes an existing item', () => {
      localStorage.setItem('key', 'value')
      removeItem('key')
      expect(localStorage.getItem('key')).toBeNull()
    })

    it('does nothing for non-existent key', () => {
      expect(() => removeItem('nonexistent')).not.toThrow()
    })
  })
})

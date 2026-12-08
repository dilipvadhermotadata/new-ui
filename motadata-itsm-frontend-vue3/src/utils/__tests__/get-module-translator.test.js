import { describe, it, expect, vi } from 'vitest'

vi.mock('@src/i18n', () => ({
  default: {
    global: {
      t: vi.fn((key, ...args) => key),
      locale: { value: 'en' },
    },
  },
}))

import {
  getModuleTranslator,
  getRootTranslator,
  getModulePluaralTranslator,
  getRootPluaralTranslator,
} from '@utils/get-module-translator'

describe('get-module-translator', () => {
  describe('getModuleTranslator', () => {
    it('returns a function', () => {
      const t = getModuleTranslator('ticket')
      expect(typeof t).toBe('function')
    })

    it('prefixes key with module name', () => {
      const t = getModuleTranslator('ticket')
      const result = t('title')
      expect(result).toBe('ticket.title')
    })

    it('handles empty module name', () => {
      const t = getModuleTranslator('')
      const result = t('title')
      expect(result).toBe('title')
    })
  })

  describe('getRootTranslator', () => {
    it('returns a function', () => {
      const t = getRootTranslator()
      expect(typeof t).toBe('function')
    })

    it('uses key without module prefix', () => {
      const t = getRootTranslator()
      const result = t('login')
      expect(result).toBe('login')
    })
  })

  describe('getModulePluaralTranslator', () => {
    it('returns a function', () => {
      const tc = getModulePluaralTranslator('asset')
      expect(typeof tc).toBe('function')
    })

    it('prefixes key with module name', () => {
      const tc = getModulePluaralTranslator('asset')
      const result = tc('item', 2)
      expect(result).toBe('asset.item')
    })
  })

  describe('getRootPluaralTranslator', () => {
    it('returns a function', () => {
      const tc = getRootPluaralTranslator()
      expect(typeof tc).toBe('function')
    })

    it('translates without module prefix', () => {
      const tc = getRootPluaralTranslator()
      const result = tc('items', 5)
      expect(result).toBe('items')
    })
  })

  describe('getModuleTranslator edge cases', () => {
    it('handles undefined module name', () => {
      const t = getModuleTranslator(undefined)
      const result = t('title')
      expect(result).toBe('title')
    })

    it('handles null module name', () => {
      const t = getModuleTranslator(null)
      const result = t('title')
      expect(result).toBe('title')
    })

    it('handles nested key', () => {
      const t = getModuleTranslator('ticket')
      const result = t('form.title')
      expect(result).toBe('ticket.form.title')
    })
  })

  describe('getModulePluaralTranslator edge cases', () => {
    it('handles empty module name', () => {
      const tc = getModulePluaralTranslator('')
      const result = tc('items', 2)
      expect(result).toBe('items')
    })

    it('calls with count and additional args', () => {
      const tc = getModulePluaralTranslator('asset')
      const result = tc('item', 3, { named: 'value' })
      expect(result).toBe('asset.item')
    })

    it('calls with count only', () => {
      const tc = getModulePluaralTranslator('ticket')
      const result = tc('status', 1)
      expect(result).toBe('ticket.status')
    })
  })

  describe('getRootPluaralTranslator edge cases', () => {
    it('calls with count and object args', () => {
      const tc = getRootPluaralTranslator()
      const result = tc('items', 3, { key: 'val' })
      expect(result).toBe('items')
    })

    it('calls with count only (no extra args)', () => {
      const tc = getRootPluaralTranslator()
      const result = tc('items', 1)
      expect(result).toBe('items')
    })
  })

  describe('getRootTranslator edge cases', () => {
    it('passes additional arguments', () => {
      const t = getRootTranslator()
      const result = t('greeting', { name: 'World' })
      expect(result).toBe('greeting')
    })
  })
})

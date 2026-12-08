import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

import { readPermissions, writePermissions, techReadPermissions } from '../utils'

describe('folder/helpers/utils', () => {
  describe('readPermissions', () => {
    it('returns the four read-permission options', () => {
      const result = readPermissions()
      expect(result).toHaveLength(4)
      expect(result.map((r) => r.key)).toEqual([
        'public',
        'all_logged_user',
        'requester',
        'requester_group',
      ])
    })

    it('every entry has text and key strings', () => {
      for (const opt of readPermissions()) {
        expect(typeof opt.text).toBe('string')
        expect(typeof opt.key).toBe('string')
      }
    })
  })

  describe('writePermissions', () => {
    it('returns the three write-permission options', () => {
      const result = writePermissions()
      expect(result).toHaveLength(3)
      expect(result.map((r) => r.key)).toEqual([
        'all_technician',
        'technician',
        'technician_group',
      ])
    })
  })

  describe('techReadPermissions', () => {
    it('returns the three tech-read options (same shape as writePermissions)', () => {
      const result = techReadPermissions()
      expect(result).toHaveLength(3)
      expect(result.map((r) => r.key)).toEqual([
        'all_technician',
        'technician',
        'technician_group',
      ])
    })
  })

  it('every helper returns a fresh array per call', () => {
    expect(readPermissions()).not.toBe(readPermissions())
    expect(writePermissions()).not.toBe(writePermissions())
    expect(techReadPermissions()).not.toBe(techReadPermissions())
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
}))

import { serviceCatelogPermissionMap, MAX_RESTRICTED_REQUESTERS } from '../option-map.js'

describe('option-map utils', () => {
  describe('serviceCatelogPermissionMap', () => {
    it('returns an array', () => {
      const result = serviceCatelogPermissionMap()
      expect(Array.isArray(result)).toBe(true)
    })

    it('returns exactly 3 options', () => {
      const result = serviceCatelogPermissionMap()
      expect(result).toHaveLength(3)
    })

    it('has public option with key "public"', () => {
      const result = serviceCatelogPermissionMap()
      const publicOption = result.find((o) => o.key === 'public')
      expect(publicOption).toBeDefined()
      expect(publicOption.text).toBe('public')
    })

    it('has all_logged_in_users option with key "all_logged_user"', () => {
      const result = serviceCatelogPermissionMap()
      const option = result.find((o) => o.key === 'all_logged_user')
      expect(option).toBeDefined()
      expect(option.text).toBe('all_logged_in_users')
    })

    it('has restricted option with key "restricted"', () => {
      const result = serviceCatelogPermissionMap()
      const option = result.find((o) => o.key === 'restricted')
      expect(option).toBeDefined()
      expect(option.text).toBe('restricted')
    })

    it('does not offer the legacy requester_group option', () => {
      const result = serviceCatelogPermissionMap()
      expect(result.find((o) => o.key === 'requester_group')).toBeUndefined()
    })

    it('each option has text and key properties', () => {
      const result = serviceCatelogPermissionMap()
      result.forEach((option) => {
        expect(option).toHaveProperty('text')
        expect(option).toHaveProperty('key')
      })
    })
  })

  describe('MAX_RESTRICTED_REQUESTERS', () => {
    it('caps individual requesters at 1000', () => {
      expect(MAX_RESTRICTED_REQUESTERS).toBe(1000)
    })
  })
})

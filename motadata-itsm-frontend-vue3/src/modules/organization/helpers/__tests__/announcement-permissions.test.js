import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (k) => k,
}))

import { SupportPortalPermissionOptions, TechnicianPortalPermissionOptions } from '../announcement-permissions'

describe('announcement-permissions', () => {
  describe('SupportPortalPermissionOptions', () => {
    it('returns 3 options', () => {
      const opts = SupportPortalPermissionOptions()
      expect(opts).toHaveLength(3)
    })

    it('includes all_requester_user, all_logged_user, requester_group keys', () => {
      const keys = SupportPortalPermissionOptions().map((o) => o.key)
      expect(keys).toContain('all_requester_user')
      expect(keys).toContain('all_logged_user')
      expect(keys).toContain('requester_group')
    })

    it('each option has text and key', () => {
      SupportPortalPermissionOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })
  })

  describe('TechnicianPortalPermissionOptions', () => {
    it('returns 2 options', () => {
      expect(TechnicianPortalPermissionOptions()).toHaveLength(2)
    })

    it('includes all_technician and technician_group keys', () => {
      const keys = TechnicianPortalPermissionOptions().map((o) => o.key)
      expect(keys).toContain('all_technician')
      expect(keys).toContain('technician_group')
    })
  })
})

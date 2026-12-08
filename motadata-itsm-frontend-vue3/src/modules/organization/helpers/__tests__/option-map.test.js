import { describe, it, expect, vi } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
}))

vi.mock('@modules/organization/config', () => ({
  default: { translationKey: 'organization' },
}))

import {
  ipRangeTypeOptions,
  ipAddressRestrictionTypeOptions,
  restrictedUserTypeOptions,
  networkTroubleshootingOptions,
} from '../option-map'

describe('option-map helpers', () => {
  describe('ipRangeTypeOptions', () => {
    it('returns 2 options with value and key', () => {
      const opts = ipRangeTypeOptions()
      expect(opts).toHaveLength(2)
      expect(opts[0]).toHaveProperty('value', 'specific_range')
      expect(opts[1]).toHaveProperty('value', 'comma_separated_ips')
    })
  })

  describe('ipAddressRestrictionTypeOptions', () => {
    it('returns ipv4 and ipv6 options', () => {
      const opts = ipAddressRestrictionTypeOptions()
      expect(opts.map((o) => o.value)).toEqual(['ipv4', 'ipv6'])
    })
  })

  describe('restrictedUserTypeOptions', () => {
    it('returns 3 options: all_users, requester, technician', () => {
      const opts = restrictedUserTypeOptions()
      expect(opts.map((o) => o.value)).toEqual(['all_users', 'requester', 'technician'])
    })
  })

  describe('networkTroubleshootingOptions', () => {
    it('returns ping, telnet, traceroute, nslookup', () => {
      const opts = networkTroubleshootingOptions()
      expect(opts.map((o) => o.key)).toEqual(['ping', 'telnet', 'traceroute', 'nslookup'])
    })
  })
})

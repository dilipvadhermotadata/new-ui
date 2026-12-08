import { describe, it, expect } from 'vitest'
import { transformIpAddressRestriction, transformIpAddressRestrictionForServer } from '@data/ip-address-restriction'

describe('ip-address-restriction.js', () => {
  describe('transformIpAddressRestriction', () => {
    it('maps all fields and joins ipList to comma-separated string', () => {
      const result = transformIpAddressRestriction({
        id: 1,
        name: 'Block',
        ipAddressRestrictionType: 'block',
        restrictedUserType: 'all',
        ipRangeType: 'range',
        isEnable: true,
        ipRangeStart: '10.0.0.1',
        ipRangeEnd: '10.0.0.255',
        description: 'Block IPs',
        ipList: ['10.0.0.1', '10.0.0.2'],
      })
      expect(result.ipList).toBe('10.0.0.1,10.0.0.2')
    })

    it('defaults ipList to empty string when null', () => {
      expect(transformIpAddressRestriction({ ipList: null }).ipList).toBe('')
    })
  })

  describe('transformIpAddressRestrictionForServer', () => {
    it('splits ipList string into array', () => {
      const result = transformIpAddressRestrictionForServer({
        name: 'Block',
        ipList: '10.0.0.1,10.0.0.2',
      })
      expect(result.ipList).toEqual(['10.0.0.1', '10.0.0.2'])
    })

    it('defaults ipList to empty array when falsy', () => {
      expect(transformIpAddressRestrictionForServer({ name: 'Block' }).ipList).toEqual([])
    })

    it('defaults isEnable to false when falsy', () => {
      expect(transformIpAddressRestrictionForServer({}).isEnable).toBe(false)
    })
  })
})

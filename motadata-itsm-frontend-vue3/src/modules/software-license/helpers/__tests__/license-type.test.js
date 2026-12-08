/**
 * Test type: Unit (pure helper)
 * Covers: licenseTypeSystemNameMap, availableCountMap, getAvailableCountForLicenseType
 */
import { describe, it, expect } from 'vitest'
import {
  licenseTypeSystemNameMap,
  availableCountMap,
  getAvailableCountForLicenseType,
} from '../license-type'

describe('license-type helper', () => {
  describe('licenseTypeSystemNameMap', () => {
    it('maps SINGLE_MACHINE to "Single Machine"', () => {
      expect(licenseTypeSystemNameMap.SINGLE_MACHINE).toBe('Single Machine')
    })

    it('contains all 11 license type keys', () => {
      expect(Object.keys(licenseTypeSystemNameMap)).toHaveLength(11)
    })

    it('all values are strings', () => {
      Object.values(licenseTypeSystemNameMap).forEach((v) => {
        expect(typeof v).toBe('string')
      })
    })
  })

  describe('availableCountMap', () => {
    it('maps SINGLE_MACHINE to allocation/purchase/installation', () => {
      expect(availableCountMap.SINGLE_MACHINE).toEqual([
        'allocation',
        'purchase',
        'installation',
      ])
    })

    it('UNLIMITED_MACHINES has empty array', () => {
      expect(availableCountMap.UNLIMITED_MACHINES).toEqual([])
    })

    it('SINGLE_USER omits installation', () => {
      expect(availableCountMap.SINGLE_USER).toEqual(['allocation', 'purchase'])
    })

    it('FREE_LICENSE has empty array', () => {
      expect(availableCountMap.FREE_LICENSE).toEqual([])
    })

    it('has the same keys as licenseTypeSystemNameMap', () => {
      expect(Object.keys(availableCountMap).sort()).toEqual(
        Object.keys(licenseTypeSystemNameMap).sort()
      )
    })
  })

  describe('getAvailableCountForLicenseType', () => {
    it('returns counts when display name matches a known license type', () => {
      expect(getAvailableCountForLicenseType('Single Machine')).toEqual([
        'allocation',
        'purchase',
        'installation',
      ])
    })

    it('returns empty array for "Unlimited Machines"', () => {
      expect(getAvailableCountForLicenseType('Unlimited Machines')).toEqual([])
    })

    it('returns counts for "Node Locked"', () => {
      expect(getAvailableCountForLicenseType('Node Locked')).toEqual([
        'allocation',
        'purchase',
        'installation',
      ])
    })

    it('returns empty array for unknown types', () => {
      expect(getAvailableCountForLicenseType('Unknown')).toEqual([])
    })

    it('returns empty array for null', () => {
      expect(getAvailableCountForLicenseType(null)).toEqual([])
    })

    it('returns empty array for undefined', () => {
      expect(getAvailableCountForLicenseType(undefined)).toEqual([])
    })
  })
})

import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

import {
  osArchitectureOptions,
  pcSystemTypeOptions,
  deviceStatusOptions,
  driveTypeOptions,
  booleanOptions,
  pointingTypeOptions,
  connectionStatusOptions,
  activationStatusOptions,
  userAccountTypeOptions,
  scopeOptions,
  memoryTypeOptions,
  varianceHistoryStatusOptions,
  assetConditionOptions,
  softwareUninstallationTaskStatusOptions,
  mobileDeviceTypeOptions,
  usbComponentStatusOptions,
  allocationStatusOptions,
  minQualntityTypeOptins,
  locationPreferenceOptions,
  enableGeolocationOptions,
  fileServerBuildHistoryStatusOptions,
} from '../option-map'

describe('asset/helpers/option-map', () => {
  const assertOptions = (fn, expectedLength = undefined) => {
    const result = fn()
    expect(Array.isArray(result)).toBe(true)
    expect(result.length).toBeGreaterThan(0)
    if (expectedLength !== undefined) expect(result).toHaveLength(expectedLength)
    result.forEach((opt) => {
      expect(opt).toHaveProperty('text')
      expect(opt).toHaveProperty('key')
    })
  }

  it('osArchitectureOptions returns 3 items', () => assertOptions(osArchitectureOptions, 3))
  it('pcSystemTypeOptions returns 9 items', () => assertOptions(pcSystemTypeOptions, 9))
  it('deviceStatusOptions returns 14 items', () => assertOptions(deviceStatusOptions, 14))
  it('driveTypeOptions returns 7 items', () => assertOptions(driveTypeOptions, 7))

  it('booleanOptions returns 2 items with true/false keys', () => {
    const result = booleanOptions()
    expect(result).toHaveLength(2)
    expect(result.some((o) => o.key === true)).toBe(true)
    expect(result.some((o) => o.key === false)).toBe(true)
  })

  it('pointingTypeOptions returns items with text and key', () => assertOptions(pointingTypeOptions))
  it('connectionStatusOptions returns items with text and key', () => assertOptions(connectionStatusOptions))
  it('activationStatusOptions returns items with text and key', () => assertOptions(activationStatusOptions))
  it('userAccountTypeOptions returns items with text and key', () => assertOptions(userAccountTypeOptions))
  it('scopeOptions returns items with text and key', () => assertOptions(scopeOptions))
  it('memoryTypeOptions returns items with text and key', () => assertOptions(memoryTypeOptions))
  it('varianceHistoryStatusOptions returns items with text and key', () => assertOptions(varianceHistoryStatusOptions))
  it('assetConditionOptions returns items with text and key', () => assertOptions(assetConditionOptions))
  it('softwareUninstallationTaskStatusOptions returns items with text and key', () => assertOptions(softwareUninstallationTaskStatusOptions))
  it('mobileDeviceTypeOptions returns items with text and key', () => assertOptions(mobileDeviceTypeOptions))
  it('usbComponentStatusOptions returns items with text and key', () => assertOptions(usbComponentStatusOptions))
  it('allocationStatusOptions returns items with text and key', () => assertOptions(allocationStatusOptions))
  it('minQualntityTypeOptins returns items with text and key', () => assertOptions(minQualntityTypeOptins))
  it('locationPreferenceOptions returns items with text and value', () => {
    const result = locationPreferenceOptions()
    expect(Array.isArray(result)).toBe(true)
    result.forEach((opt) => {
      expect(opt).toHaveProperty('text')
      expect(opt).toHaveProperty('value')
    })
  })

  it('enableGeolocationOptions returns items with text and value', () => {
    const result = enableGeolocationOptions()
    expect(Array.isArray(result)).toBe(true)
    result.forEach((opt) => {
      expect(opt).toHaveProperty('text')
      expect(opt).toHaveProperty('value')
    })
  })

  it('fileServerBuildHistoryStatusOptions returns items with text and key', () => assertOptions(fileServerBuildHistoryStatusOptions))
})

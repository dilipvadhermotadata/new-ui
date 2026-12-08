import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/color', () => ({
  colors: { 'warning-light': '#ffc107', success: '#28a745' },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => Math.random().toString(36).slice(2)),
}))

import {
  discoveryTypeOptions,
  ipRangeTypeOptions,
  baselineStatusOtions,
  assetMovementTypeOptions,
  movementStatusOptions,
  assetMovementStatusOptions,
  returnableTypeOptions,
  transferTypeOptions,
  repairedTypeOptions,
  assetTypeOptions,
  agentOsPlatformOptions,
  agentBuildOptions,
  usbConfigurationTypeOptions,
  usbConfigurationActionOptions,
  runAsUserTypeOptions,
  usbConfigurationPlatformOptions,
  normalizationRuleTypeOptions,
} from '../option-map'

describe('asset-management/helpers/option-map', () => {
  const assertOptions = (fn) => {
    const result = fn()
    expect(Array.isArray(result)).toBe(true)
    expect(result.length).toBeGreaterThan(0)
    result.forEach((opt) => {
      expect(opt).toHaveProperty('text')
      expect(opt).toHaveProperty('key')
    })
  }

  it('discoveryTypeOptions returns items with text/key/value', () => {
    const result = discoveryTypeOptions()
    expect(Array.isArray(result)).toBe(true)
    result.forEach((o) => {
      expect(o).toHaveProperty('text')
      expect(o).toHaveProperty('key')
      expect(o).toHaveProperty('value')
    })
  })

  it('discoveryTypeOptions includes WMI and SSH', () => {
    const result = discoveryTypeOptions()
    expect(result.some((o) => o.key === 'wmi')).toBe(true)
    expect(result.some((o) => o.key === 'ssh')).toBe(true)
  })

  it('ipRangeTypeOptions returns 3 items', () => {
    const result = ipRangeTypeOptions()
    expect(result).toHaveLength(3)
  })

  it('baselineStatusOtions returns items with color', () => {
    const result = baselineStatusOtions()
    expect(result.length).toBeGreaterThan(0)
    result.forEach((o) => expect(o).toHaveProperty('color'))
  })

  it('assetMovementTypeOptions returns items', () => assertOptions(assetMovementTypeOptions))
  it('movementStatusOptions returns items', () => assertOptions(movementStatusOptions))
  it('assetMovementStatusOptions returns items', () => assertOptions(assetMovementStatusOptions))
  it('returnableTypeOptions returns items', () => assertOptions(returnableTypeOptions))
  it('transferTypeOptions returns items', () => assertOptions(transferTypeOptions))
  it('repairedTypeOptions returns items', () => assertOptions(repairedTypeOptions))
  it('assetTypeOptions returns items', () => assertOptions(assetTypeOptions))
  it('agentOsPlatformOptions returns items', () => assertOptions(agentOsPlatformOptions))

  it('agentBuildOptions returns an object', () => {
    const result = agentBuildOptions()
    expect(typeof result).toBe('object')
    expect(result).not.toBeNull()
  })

  it('usbConfigurationTypeOptions returns items', () => assertOptions(usbConfigurationTypeOptions))
  it('usbConfigurationActionOptions returns items', () => assertOptions(usbConfigurationActionOptions))
  it('runAsUserTypeOptions returns items', () => assertOptions(runAsUserTypeOptions))
  it('usbConfigurationPlatformOptions returns items', () => assertOptions(usbConfigurationPlatformOptions))
  it('normalizationRuleTypeOptions returns items', () => assertOptions(normalizationRuleTypeOptions))
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
  getCurrentUser: vi.fn(() => ({})),
}))

import { getModuleOptions } from '../handle-modules-permissions'
import { useLicenseStore } from '@state/license/licenseStore'

describe('getModuleOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  function setupLicense(modules) {
    useLicenseStore().$patch({
      license: { availableModules: modules },
    })
  }

  it('returns empty array when no modules requested', () => {
    setupLicense(['request', 'problem'])
    const result = getModuleOptions([])
    expect(result).toEqual([])
  })

  it('returns request module when available in license and requested', () => {
    setupLicense(['request'])
    const result = getModuleOptions(['request'])
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({
      value: 'request',
      key: 'request',
    })
  })

  it('excludes request module when not in license', () => {
    setupLicense(['problem'])
    const result = getModuleOptions(['request'])
    expect(result).toHaveLength(0)
  })

  it('returns multiple modules when all available', () => {
    setupLicense(['request', 'problem', 'change', 'release'])
    const result = getModuleOptions(['request', 'problem', 'change', 'release'])
    expect(result).toHaveLength(4)
  })

  it('filters out modules not in license', () => {
    setupLicense(['request', 'change'])
    const result = getModuleOptions(['request', 'problem', 'change', 'release'])
    expect(result).toHaveLength(2)
    expect(result.map((o) => o.value)).toEqual(['request', 'change'])
  })

  it('returns asset module when available', () => {
    setupLicense(['asset'])
    const result = getModuleOptions(['asset'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('asset')
  })

  it('includes asset_update when showAssetUpdateModule is true', () => {
    setupLicense(['asset'])
    const result = getModuleOptions(['asset'], true)
    expect(result).toHaveLength(2)
    expect(result.map((o) => o.value)).toContain('asset_update')
  })

  it('does not include asset_update when showAssetUpdateModule is false', () => {
    setupLicense(['asset'])
    const result = getModuleOptions(['asset'], false)
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('asset')
  })

  it('returns asset sub-types when asset license available', () => {
    setupLicense(['asset'])
    const result = getModuleOptions([
      'asset_hardware',
      'asset_software',
      'asset_non_it',
      'asset_consumable',
    ])
    expect(result).toHaveLength(4)
  })

  it('excludes asset sub-types when asset license not available', () => {
    setupLicense(['request'])
    const result = getModuleOptions([
      'asset_hardware',
      'asset_software',
    ])
    expect(result).toHaveLength(0)
  })

  it('returns cmdb module when available', () => {
    setupLicense(['cmdb'])
    const result = getModuleOptions(['cmdb'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('cmdb')
  })

  it('returns contract module when available', () => {
    setupLicense(['contract'])
    const result = getModuleOptions(['contract'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('contract')
  })

  it('returns purchase module when available', () => {
    setupLicense(['purchase'])
    const result = getModuleOptions(['purchase'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('purchase')
  })

  it('returns knowledge module (no license check)', () => {
    setupLicense([]) // Empty license
    const result = getModuleOptions(['knowledge'])
    // Knowledge doesn't check availableModules
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('knowledge')
  })

  it('returns user module (no license check)', () => {
    setupLicense([])
    const result = getModuleOptions(['user'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('user')
  })

  it('returns user_leave module (no license check)', () => {
    setupLicense([])
    const result = getModuleOptions(['user_leave'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('user_leave')
  })

  it('returns admin module (no license check)', () => {
    setupLicense([])
    const result = getModuleOptions(['admin'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('admin')
  })

  it('returns task module when available', () => {
    setupLicense(['task'])
    const result = getModuleOptions(['task'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('task')
  })

  it('returns project module when available', () => {
    setupLicense(['project'])
    const result = getModuleOptions(['project'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('project')
  })

  it('returns deployment module with remote_deployment value', () => {
    setupLicense(['deployment'])
    const result = getModuleOptions(['deployment'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('remote_deployment')
  })

  it('returns patch module when available', () => {
    setupLicense(['patch'])
    const result = getModuleOptions(['patch'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('patch')
  })

  it('returns service_catalog module when available', () => {
    setupLicense(['service_catalog'])
    const result = getModuleOptions(['service_catalog'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('service_catalog')
  })

  it('returns agent module when asset or cmdb or deployment is available', () => {
    setupLicense(['asset'])
    const result = getModuleOptions(['agent'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('agent')
  })

  it('excludes agent module when no asset/cmdb/deployment license', () => {
    setupLicense(['request'])
    const result = getModuleOptions(['agent'])
    expect(result).toHaveLength(0)
  })

  it('returns software_license when asset license available', () => {
    setupLicense(['asset'])
    const result = getModuleOptions(['software_license'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('software_license')
  })

  it('returns asset_movement when asset license available', () => {
    setupLicense(['asset'])
    const result = getModuleOptions(['asset_movement'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('asset_movement')
  })

  it('each option has text, value, and key properties', () => {
    setupLicense(['request', 'problem', 'asset'])
    const result = getModuleOptions(['request', 'problem', 'asset'])
    result.forEach((option) => {
      expect(option).toHaveProperty('text')
      expect(option).toHaveProperty('value')
      expect(option).toHaveProperty('key')
    })
  })
})

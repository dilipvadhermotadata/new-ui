import { describe, it, expect, vi } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (key) => `tc:${key}`,
}))

// Proxy so any Constants.XXX resolves to the lowercase key, matching the real constant values.
vi.mock('@/constants', () => ({
  default: new Proxy(
    {},
    { get: (_, prop) => (typeof prop === 'string' ? prop.toLowerCase() : undefined) }
  ),
}))

import {
  accessScopeModules,
  taskSourceModules,
  getLicensedScopeModules,
} from '../access-scope-available-modules'

describe('access-scope-available-modules', () => {
  describe('accessScopeModules', () => {
    it('covers the 14 modules a scope can hold', () => {
      expect(accessScopeModules).toHaveLength(14)
      expect(accessScopeModules.map((m) => m.value)).toEqual([
        'request',
        'problem',
        'change',
        'release',
        'task',
        'project',
        'asset_hardware',
        'asset_software',
        'asset_non_it',
        'asset_consumable',
        'cmdb',
        'contract',
        'purchase',
        'software_license',
      ])
    })

    it('gives every module an icon for the scope form rail', () => {
      accessScopeModules.forEach((m) => {
        expect(m.icon).toBeTruthy()
      })
    })

    it('gives every module a license key', () => {
      accessScopeModules.forEach((m) => {
        expect(m.license).toBeTruthy()
      })
    })

    // Endpoint was dropped from the unified scope; it must not creep back in.
    it('does not offer the endpoint module', () => {
      expect(accessScopeModules.map((m) => m.value)).not.toContain('endpoint')
    })

    it('unlocks every asset sub-type, and software license, with the asset license', () => {
      const assetBacked = accessScopeModules
        .filter((m) => [].concat(m.license).includes('asset'))
        .map((m) => m.value)
      expect(assetBacked).toEqual([
        'asset_hardware',
        'asset_software',
        'asset_non_it',
        'asset_consumable',
        'software_license',
      ])
    })
  })

  describe('taskSourceModules', () => {
    it('lists the parents a Task entry may name', () => {
      expect(taskSourceModules).toEqual([
        'request',
        'problem',
        'change',
        'release',
        'project',
        'asset_hardware',
        'asset_non_it',
        'asset_consumable',
        'cmdb',
      ])
    })

    it('does not name task itself', () => {
      expect(taskSourceModules).not.toContain('task')
    })

    it('does not offer Service Catalog as a parent', () => {
      expect(taskSourceModules).not.toContain('service_catalog')
    })
  })

  describe('getLicensedScopeModules', () => {
    it('returns nothing when no license is held', () => {
      expect(getLicensedScopeModules([])).toEqual([])
    })

    it('defaults to no license when called with no argument', () => {
      expect(getLicensedScopeModules()).toEqual([])
    })

    it('shapes each option as key/value/translated text, with the rail icon', () => {
      expect(getLicensedScopeModules(['request'])).toEqual([
        { key: 'request', value: 'request', text: 'tc:request', icon: 'ticket-alt' },
      ])
    })

    it('one license unlocks every module behind it', () => {
      expect(getLicensedScopeModules(['asset']).map((m) => m.value)).toEqual([
        'asset_hardware',
        'asset_software',
        'asset_non_it',
        'asset_consumable',
        'software_license',
      ])
    })

    it('keeps the declared order rather than the license order', () => {
      expect(getLicensedScopeModules(['cmdb', 'request']).map((m) => m.value)).toEqual([
        'request',
        'cmdb',
      ])
    })

    it('ignores licenses that unlock nothing here', () => {
      expect(getLicensedScopeModules(['request', 'patch', 'vuln']).map((m) => m.value)).toEqual([
        'request',
      ])
    })

    it('offers all 14 modules when every license is held', () => {
      const everyLicense = [...new Set(accessScopeModules.flatMap((m) => [].concat(m.license)))]
      expect(getLicensedScopeModules(everyLicense)).toHaveLength(14)
    })
  })
})

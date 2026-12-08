import { describe, it, expect, vi } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    CHANGE: 'change',
    PROBLEM: 'problem',
    RELEASE: 'release',
    CONTRACT: 'contract',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    SEND_TO_REPAIR: 'send_to_repair',
    RETURN_FROM_REPAIR: 'return_from_repair',
    ASSET_TRANSFER: 'asset_transfer',
  },
}))

import { moduleTabsConfig } from '../helper'

describe('print-template/helper.js — moduleTabsConfig', () => {
  it('returns a fresh object on each call (not cached)', () => {
    const a = moduleTabsConfig()
    const b = moduleTabsConfig()
    expect(a).not.toBe(b)
  })

  it('includes request, change, problem, release, contract, cmdb, purchase, asset, asset_movement keys', () => {
    const keys = Object.keys(moduleTabsConfig())
    expect(keys).toContain('request')
    expect(keys).toContain('change')
    expect(keys).toContain('problem')
    expect(keys).toContain('release')
    expect(keys).toContain('contract')
    expect(keys).toContain('cmdb')
    expect(keys).toContain('purchase')
    expect(keys).toContain('asset')
    expect(keys).toContain('asset_movement')
  })

  it('orders tabs as Request, Change, Problem, Release, Contract, CMDB, Purchase, Asset, Asset Movement', () => {
    const keys = Object.keys(moduleTabsConfig())
    expect(keys).toEqual([
      'request',
      'change',
      'problem',
      'release',
      'contract',
      'cmdb',
      'purchase',
      'asset',
      'asset_movement',
    ])
  })

  describe('request module', () => {
    const req = () => moduleTabsConfig().request

    it('has 2 portal sub-tabs (technician, support)', () => {
      expect(req().tabs).toHaveLength(2)
    })

    it('portal tab values are technician_portal and support_portal', () => {
      const values = req().tabs.map((t) => t.value)
      expect(values).toContain('technician_portal')
      expect(values).toContain('support_portal')
    })

    it('hasModel is true', () => {
      expect(req().hasModel).toBe(true)
    })

    it('isModuleEnabledForUser returns true when admin.request_management is present', () => {
      expect(req().isModuleEnabledForUser(['admin.request_management'])).toBe(true)
    })

    it('isModuleEnabledForUser returns false when permission missing', () => {
      expect(req().isModuleEnabledForUser(['admin.change_management'])).toBe(false)
    })

    it('isModuleAvailable returns true when "request" is in availableModules', () => {
      expect(req().isModuleAvailable(['request', 'change'])).toBe(true)
    })

    it('isModuleAvailable returns false when "request" is absent', () => {
      expect(req().isModuleAvailable(['change'])).toBe(false)
    })
  })

  describe('change module', () => {
    const ch = () => moduleTabsConfig().change

    it('isModuleEnabledForUser checks admin.change_management', () => {
      expect(ch().isModuleEnabledForUser(['admin.change_management'])).toBe(true)
      expect(ch().isModuleEnabledForUser(['admin.request_management'])).toBe(false)
    })

    it('isModuleAvailable checks Constants.CHANGE', () => {
      expect(ch().isModuleAvailable(['change'])).toBe(true)
      expect(ch().isModuleAvailable(['request'])).toBe(false)
    })
  })

  describe('problem module', () => {
    const pr = () => moduleTabsConfig().problem

    it('has no sub-tabs', () => {
      expect(pr().tabs).toEqual([])
    })

    it('hasModel is true', () => {
      expect(pr().hasModel).toBe(true)
    })

    it('isModuleEnabledForUser checks admin.problem_management', () => {
      expect(pr().isModuleEnabledForUser(['admin.problem_management'])).toBe(true)
      expect(pr().isModuleEnabledForUser([])).toBe(false)
      expect(pr().isModuleEnabledForUser(['admin.change_management'])).toBe(false)
    })

    it('isModuleAvailable checks Constants.PROBLEM', () => {
      expect(pr().isModuleAvailable(['problem'])).toBe(true)
      expect(pr().isModuleAvailable(['request'])).toBe(false)
    })

    it('is gated off when permission is present but license is not', () => {
      expect(pr().isModuleEnabledForUser(['admin.problem_management'])).toBe(true)
      expect(pr().isModuleAvailable(['request'])).toBe(false)
    })

    it('is enabled when both permission and license are present', () => {
      expect(pr().isModuleEnabledForUser(['admin.problem_management'])).toBe(true)
      expect(pr().isModuleAvailable(['problem'])).toBe(true)
    })
  })

  describe('release module', () => {
    const rl = () => moduleTabsConfig().release

    it('has no sub-tabs', () => {
      expect(rl().tabs).toEqual([])
    })

    it('hasModel is true', () => {
      expect(rl().hasModel).toBe(true)
    })

    it('isModuleEnabledForUser checks admin.release_management', () => {
      expect(rl().isModuleEnabledForUser(['admin.release_management'])).toBe(true)
      expect(rl().isModuleEnabledForUser([])).toBe(false)
    })

    it('isModuleAvailable checks Constants.RELEASE', () => {
      expect(rl().isModuleAvailable(['release'])).toBe(true)
      expect(rl().isModuleAvailable(['request'])).toBe(false)
    })
  })

  describe('contract module', () => {
    const co = () => moduleTabsConfig().contract

    it('has no sub-tabs', () => {
      expect(co().tabs).toEqual([])
    })

    it('hasModel is true', () => {
      expect(co().hasModel).toBe(true)
    })

    it('isModuleEnabledForUser checks admin.contract_management', () => {
      expect(co().isModuleEnabledForUser(['admin.contract_management'])).toBe(true)
      expect(co().isModuleEnabledForUser([])).toBe(false)
    })

    it('isModuleAvailable checks Constants.CONTRACT', () => {
      expect(co().isModuleAvailable(['contract'])).toBe(true)
      expect(co().isModuleAvailable(['request'])).toBe(false)
    })
  })

  describe('cmdb module', () => {
    const cm = () => moduleTabsConfig().cmdb

    it('has no sub-tabs', () => {
      expect(cm().tabs).toEqual([])
    })

    it('hasModel is true', () => {
      expect(cm().hasModel).toBe(true)
    })

    it('isModuleEnabledForUser checks admin.cmdb_management', () => {
      expect(cm().isModuleEnabledForUser(['admin.cmdb_management'])).toBe(true)
      expect(cm().isModuleEnabledForUser([])).toBe(false)
    })

    it('isModuleAvailable checks Constants.CMDB', () => {
      expect(cm().isModuleAvailable(['cmdb'])).toBe(true)
      expect(cm().isModuleAvailable(['request'])).toBe(false)
    })
  })

  describe('purchase module', () => {
    const pu = () => moduleTabsConfig().purchase

    it('isModuleEnabledForUser checks admin.purchase_management', () => {
      expect(pu().isModuleEnabledForUser(['admin.purchase_management'])).toBe(true)
    })

    it('isModuleAvailable checks Constants.PURCHASE', () => {
      expect(pu().isModuleAvailable(['purchase'])).toBe(true)
      expect(pu().isModuleAvailable(['request'])).toBe(false)
    })
  })

  describe('asset module', () => {
    const as = () => moduleTabsConfig().asset

    it('has 4 sub-tabs (hardware, software, non-it, consumable)', () => {
      expect(as().tabs).toHaveLength(4)
    })

    it('sub-tab values are the 4 asset hardware constants', () => {
      const values = as().tabs.map((t) => t.value)
      expect(values).toContain('asset_hardware')
      expect(values).toContain('asset_software')
      expect(values).toContain('asset_non_it')
      expect(values).toContain('asset_consumable')
    })

    it('hasModel is true', () => {
      expect(as().hasModel).toBe(true)
    })

    it('isModuleEnabledForUser checks admin.asset_management', () => {
      expect(as().isModuleEnabledForUser(['admin.asset_management'])).toBe(true)
    })

    it('isModuleAvailable checks Constants.ASSET', () => {
      expect(as().isModuleAvailable(['asset'])).toBe(true)
      expect(as().isModuleAvailable(['request'])).toBe(false)
    })
  })

  describe('asset_movement module', () => {
    const am = () => moduleTabsConfig().asset_movement

    it('has 3 sub-tabs (send_to_repair, return_from_repair, asset_transfer)', () => {
      expect(am().tabs).toHaveLength(3)
    })

    it('sub-tab values match movement types', () => {
      const values = am().tabs.map((t) => t.value)
      expect(values).toContain('send_to_repair')
      expect(values).toContain('return_from_repair')
      expect(values).toContain('asset_transfer')
    })

    it('hasModel is false (no ITSM model)', () => {
      expect(am().hasModel).toBe(false)
    })

    it('isModuleEnabledForUser checks admin.asset_management', () => {
      expect(am().isModuleEnabledForUser(['admin.asset_management'])).toBe(true)
      expect(am().isModuleEnabledForUser([])).toBe(false)
    })

    it('isModuleAvailable checks Constants.ASSET', () => {
      expect(am().isModuleAvailable(['asset'])).toBe(true)
    })
  })
})

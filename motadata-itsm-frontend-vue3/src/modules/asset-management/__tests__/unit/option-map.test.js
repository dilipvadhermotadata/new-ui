import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@utils/color', () => ({
  colors: {
    'warning-light': '#FFF',
    success: '#0F0',
    error: '#F00',
    'neutral-light': '#CCC',
  },
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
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
} from '../../helpers/option-map'

describe('option-map helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('discoveryTypeOptions', () => {
    it('returns array of discovery types', () => {
      const options = discoveryTypeOptions()
      expect(Array.isArray(options)).toBe(true)
      expect(options.length).toBeGreaterThan(0)
    })

    it('includes WMI option', () => {
      const options = discoveryTypeOptions()
      expect(options.some((o) => o.key === 'wmi')).toBe(true)
    })

    it('includes SSH option', () => {
      const options = discoveryTypeOptions()
      expect(options.some((o) => o.key === 'ssh')).toBe(true)
    })

    it('each option has text, key, and value', () => {
      discoveryTypeOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
        expect(opt).toHaveProperty('value')
      })
    })
  })

  describe('ipRangeTypeOptions', () => {
    it('returns 3 options', () => {
      expect(ipRangeTypeOptions().length).toBe(3)
    })

    it('includes entire_network option', () => {
      expect(ipRangeTypeOptions().some((o) => o.key === 'entire_network')).toBe(true)
    })

    it('includes specific_range option', () => {
      expect(ipRangeTypeOptions().some((o) => o.key === 'specific_range')).toBe(true)
    })
  })

  describe('baselineStatusOtions', () => {
    it('returns draft and published options', () => {
      const options = baselineStatusOtions()
      expect(options.some((o) => o.key === 'draft')).toBe(true)
      expect(options.some((o) => o.key === 'published')).toBe(true)
    })

    it('each option has a color', () => {
      baselineStatusOtions().forEach((opt) => {
        expect(opt).toHaveProperty('color')
      })
    })
  })

  describe('assetMovementTypeOptions', () => {
    it('includes send_to_repair, return_from_repair, and asset_transfer', () => {
      const options = assetMovementTypeOptions()
      expect(options.some((o) => o.key === 'send_to_repair')).toBe(true)
      expect(options.some((o) => o.key === 'return_from_repair')).toBe(true)
      expect(options.some((o) => o.key === 'asset_transfer')).toBe(true)
    })
  })

  describe('movementStatusOptions', () => {
    it('returns requested, completed, cancelled', () => {
      const options = movementStatusOptions()
      expect(options.some((o) => o.key === 'requested')).toBe(true)
      expect(options.some((o) => o.key === 'completed')).toBe(true)
      expect(options.some((o) => o.key === 'cancelled')).toBe(true)
    })
  })

  describe('assetMovementStatusOptions', () => {
    it('returns none, out_movement, in_repair, in_movement', () => {
      const options = assetMovementStatusOptions()
      const keys = options.map((o) => o.key)
      expect(keys).toContain('none')
      expect(keys).toContain('out_movement')
      expect(keys).toContain('in_repair')
      expect(keys).toContain('in_movement')
    })
  })

  describe('returnableTypeOptions', () => {
    it('includes returnable and non_returnable', () => {
      const options = returnableTypeOptions()
      expect(options.some((o) => o.key === 'returnable')).toBe(true)
      expect(options.some((o) => o.key === 'non_returnable')).toBe(true)
    })
  })

  describe('transferTypeOptions', () => {
    it('includes temporary_transfer and permanent_transfer', () => {
      const options = transferTypeOptions()
      expect(options.some((o) => o.key === 'temporary_transfer')).toBe(true)
      expect(options.some((o) => o.key === 'permanent_transfer')).toBe(true)
    })
  })

  describe('repairedTypeOptions', () => {
    it('includes repaired and not_repaired', () => {
      const options = repairedTypeOptions()
      expect(options.some((o) => o.key === 'repaired')).toBe(true)
      expect(options.some((o) => o.key === 'not_repaired')).toBe(true)
    })
  })

  describe('assetTypeOptions', () => {
    it('includes hardware and non-IT', () => {
      const options = assetTypeOptions()
      expect(options.some((o) => o.key === 'asset_hardware')).toBe(true)
      expect(options.some((o) => o.key === 'asset_non_it')).toBe(true)
    })
  })

  describe('agentOsPlatformOptions', () => {
    it('includes windows, mac, and unix variants', () => {
      const options = agentOsPlatformOptions()
      expect(options.some((o) => o.key === 'windows')).toBe(true)
      expect(options.some((o) => o.key === 'mac')).toBe(true)
      expect(options.some((o) => o.key === 'unix')).toBe(true)
    })

    it('has more than 10 platform options', () => {
      expect(agentOsPlatformOptions().length).toBeGreaterThan(10)
    })
  })

  describe('agentBuildOptions', () => {
    it('returns object with fields array', () => {
      const result = agentBuildOptions()
      expect(result).toHaveProperty('fields')
      expect(Array.isArray(result.fields)).toBe(true)
    })

    it('fields include discovery paramName', () => {
      const result = agentBuildOptions()
      expect(result.fields.some((f) => f.paramName === 'discovery')).toBe(true)
    })
  })

  describe('usbConfigurationTypeOptions', () => {
    it('returns USB device types', () => {
      const options = usbConfigurationTypeOptions()
      expect(options.some((o) => o.key === 'mouse')).toBe(true)
      expect(options.some((o) => o.key === 'disk_drive')).toBe(true)
    })

    it('each option has text, key, value', () => {
      usbConfigurationTypeOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
        expect(opt).toHaveProperty('value')
      })
    })
  })

  describe('usbConfigurationActionOptions', () => {
    it('returns block and unblock', () => {
      const options = usbConfigurationActionOptions()
      expect(options.some((o) => o.key === 'block')).toBe(true)
      expect(options.some((o) => o.key === 'unblock')).toBe(true)
    })
  })

  describe('runAsUserTypeOptions', () => {
    it('returns current_user and computer', () => {
      const options = runAsUserTypeOptions()
      expect(options.some((o) => o.key === 'current_user')).toBe(true)
      expect(options.some((o) => o.key === 'computer')).toBe(true)
    })
  })

  describe('usbConfigurationPlatformOptions', () => {
    it('returns unix and windows', () => {
      const options = usbConfigurationPlatformOptions()
      expect(options.some((o) => o.key === 'unix')).toBe(true)
      expect(options.some((o) => o.key === 'windows')).toBe(true)
    })
  })

  describe('normalizationRuleTypeOptions', () => {
    it('returns field_assignment and software_suite', () => {
      const options = normalizationRuleTypeOptions()
      expect(options.some((o) => o.key === 'field_assignment')).toBe(true)
      expect(options.some((o) => o.key === 'software_suite')).toBe(true)
    })
  })
})

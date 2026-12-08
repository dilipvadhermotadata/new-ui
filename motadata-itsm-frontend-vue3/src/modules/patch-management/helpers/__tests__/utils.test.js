/**
 * @testType Unit
 * @covers src/modules/patch-management/helpers/utils.js
 * @description Tests patch management utility exports, including the FILESERVER_HOST_SUFFIX
 * constant and the deploymentDaysOptions array used in deployment scheduling.
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

import {
  deploymentDaysOptions,
  FILESERVER_HOST_SUFFIX,
} from '../utils'

describe('patch-management helpers/utils', () => {
  describe('FILESERVER_HOST_SUFFIX', () => {
    it('is /fileserver', () => {
      expect(FILESERVER_HOST_SUFFIX).toBe('/fileserver')
    })
  })

  describe('deploymentDaysOptions', () => {
    it('returns an array of 7 day options', () => {
      const options = deploymentDaysOptions()
      expect(options).toHaveLength(7)
    })

    it('each option has text and key properties', () => {
      const options = deploymentDaysOptions()
      options.forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('contains all days of the week', () => {
      const options = deploymentDaysOptions()
      const keys = options.map((o) => o.key)
      expect(keys).toEqual([
        'SUNDAY',
        'MONDAY',
        'TUESDAY',
        'WEDNESDAY',
        'THURSDAY',
        'FRIDAY',
        'SATURDAY',
      ])
    })

    it('text values are translation keys (from mocked translator)', () => {
      const options = deploymentDaysOptions()
      expect(options[0].text).toBe('sunday')
      expect(options[6].text).toBe('saturday')
    })
  })
})

import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import {
  packageFileTypeOptions,
  userTypeOptions,
  packagesLocationTypeOptions,
  packageOsPlatformOptions,
  deployActionOptions,
} from '../option-map'

describe('packages/helpers/option-map', () => {
  describe('packageFileTypeOptions', () => {
    it('returns 5 entries', () => {
      expect(packageFileTypeOptions()).toHaveLength(5)
    })

    it('contains MSI/MSP, EXE, Script, Application, Zip in order', () => {
      const opts = packageFileTypeOptions()
      expect(opts.map((o) => o.value)).toEqual(['msi', 'exe', 'script', 'application', 'zip'])
      expect(opts.map((o) => o.text)).toEqual([
        'MSI/MSP',
        'EXE',
        'Script',
        'Application',
        'Zip',
      ])
    })

    it('returns a fresh array each call', () => {
      expect(packageFileTypeOptions()).not.toBe(packageFileTypeOptions())
    })
  })

  describe('userTypeOptions', () => {
    it('returns current_user and system_user', () => {
      const opts = userTypeOptions()
      expect(opts).toEqual([
        { text: 'Current User', key: 'current_user' },
        { text: 'System User', key: 'system_user' },
      ])
    })
  })

  describe('packagesLocationTypeOptions', () => {
    it('returns shared_directory and local_computer', () => {
      const opts = packagesLocationTypeOptions()
      expect(opts).toEqual([
        { text: 'Shared Directory', value: 'shared_directory' },
        { text: 'Local Directory', value: 'local_computer' },
      ])
    })
  })

  describe('packageOsPlatformOptions', () => {
    it('returns 3 entries with windows, mac, unix keys', () => {
      const opts = packageOsPlatformOptions()
      expect(opts.map((o) => o.key)).toEqual(['windows', 'mac', 'unix'])
    })

    it('uses translator for text', () => {
      const opts = packageOsPlatformOptions()
      expect(opts[0].text).toBe('windows')
      expect(opts[1].text).toBe('mac')
      expect(opts[2].text).toBe('linux')
    })
  })

  describe('deployActionOptions', () => {
    it('returns Install and Uninstall', () => {
      expect(deployActionOptions()).toEqual([
        { text: 'Install', value: 'install' },
        { text: 'Uninstall', value: 'uninstall' },
      ])
    })
  })
})

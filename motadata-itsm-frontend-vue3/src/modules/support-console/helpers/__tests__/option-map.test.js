import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
}))

import { databaseBackupPathOptions, systemMonitoringTypesOptions } from '../option-map'

describe('support-console/helpers/option-map', () => {
  describe('databaseBackupPathOptions', () => {
    it('returns Local and FTP as valid backup paths', () => {
      const opts = databaseBackupPathOptions()
      expect(opts).toHaveLength(2)
      expect(opts).toEqual([
        { text: 'Local', value: 'local' },
        { text: 'FTP', value: 'ftp' },
      ])
    })
  })

  describe('systemMonitoringTypesOptions', () => {
    it('returns the 6 monitoring types in expected order', () => {
      const opts = systemMonitoringTypesOptions()
      const keys = opts.map((o) => o.key)
      expect(keys).toEqual(['dc_dr', 'serviceops', 'nsq', 'nginx', 'elastic', 'postgresql'])
    })

    it('every option has a translated text and a key', () => {
      const opts = systemMonitoringTypesOptions()
      opts.forEach((o) => {
        expect(typeof o.text).toBe('string')
        expect(typeof o.key).toBe('string')
        expect(o.key.length).toBeGreaterThan(0)
      })
    })
  })
})

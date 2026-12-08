import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@constants', () => ({
  default: { PATCH: 'patch' },
}))

const availableModules = { value: [] }
vi.mock('@/state/license/licenseStore', () => ({
  useLicenseStore: () => ({
    get availableModules() {
      return availableModules.value
    },
  }),
}))

import { vulnViewTypeOptions } from '../vuln-view-type'

describe('vuln-view-type', () => {
  beforeEach(() => {
    availableModules.value = []
  })

  describe('with Patch Management license', () => {
    beforeEach(() => {
      availableModules.value = ['patch']
    })

    it('returns 3 options', () => {
      expect(vulnViewTypeOptions()).toHaveLength(3)
    })

    it('contains vuln_patch_cve_view, cve_view and endpoint_view keys', () => {
      const keys = vulnViewTypeOptions().map((o) => o.key)
      expect(keys).toEqual(['vuln_patch_cve_view', 'cve_view', 'endpoint_view'])
    })
  })

  describe('without Patch Management license', () => {
    it('hides the vuln_patch_cve_view option', () => {
      const keys = vulnViewTypeOptions().map((o) => o.key)
      expect(keys).toEqual(['cve_view', 'endpoint_view'])
      expect(keys).not.toContain('vuln_patch_cve_view')
    })

    it('returns only 2 options', () => {
      expect(vulnViewTypeOptions()).toHaveLength(2)
    })
  })

  it('reflects license changes on each call', () => {
    availableModules.value = []
    expect(vulnViewTypeOptions()).toHaveLength(2)
    availableModules.value = ['patch']
    expect(vulnViewTypeOptions()).toHaveLength(3)
  })
})

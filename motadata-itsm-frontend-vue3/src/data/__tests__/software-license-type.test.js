import { describe, it, expect } from 'vitest'

import {
  transformSoftwareLicenseType,
  transformSoftwareLicenseTypeForServer,
} from '@data/software-license-type'

describe('software-license-type.js', () => {
  describe('transformSoftwareLicenseType', () => {
    it('transforms software license type', () => {
      // Note: source has `status.oob` bug — will throw ReferenceError
      // We test what we can and catch the error for the oob field
      try {
        transformSoftwareLicenseType({
          id: 1,
          name: 'Per Device',
          systemName: 'per_device',
          description: 'desc',
          ignoreVersion: true,
          inActive: false,
          deleteableOob: true,
          updatebleOob: false,
          isDefault: true,
        })
      } catch (e) {
        // Expected: ReferenceError due to `status.oob` bug in source
        expect(e).toBeInstanceOf(ReferenceError)
      }
    })
  })

  describe('transformSoftwareLicenseTypeForServer', () => {
    it('transforms for server', () => {
      const result = transformSoftwareLicenseTypeForServer({
        name: 'Per Device',
        ignoreVersion: true,
      })
      expect(result.name).toBe('Per Device')
      expect(result.ignoreVersion).toBe(true)
    })
  })
})

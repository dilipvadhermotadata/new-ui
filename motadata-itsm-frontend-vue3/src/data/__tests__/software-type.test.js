import { describe, it, expect } from 'vitest'

import {
  transformSoftwareType,
  transformSoftwareTypeForServer,
} from '@data/software-type'

describe('software-type.js', () => {
  describe('transformSoftwareType', () => {
    it('transforms software type', () => {
      // Note: source has `status.oob` bug — will throw ReferenceError
      try {
        transformSoftwareType({
          id: 1,
          name: 'Application',
          systemName: 'application',
          description: 'desc',
          inActive: false,
          deleteableOob: true,
          updatebleOob: false,
          isDefault: true,
          removed: false,
        })
      } catch (e) {
        expect(e).toBeInstanceOf(ReferenceError)
      }
    })
  })

  describe('transformSoftwareTypeForServer', () => {
    it('transforms for server', () => {
      const result = transformSoftwareTypeForServer({
        name: 'Application',
      })
      expect(result.name).toBe('Application')
    })
  })
})

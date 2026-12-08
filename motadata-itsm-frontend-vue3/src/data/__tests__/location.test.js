import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

import {
  transformLocation,
  transformLocationForServer,
  transformLocationRecursive,
  transformNameWithArchive,
} from '@data/location'

describe('location.js', () => {
  describe('transformNameWithArchive', () => {
    it('returns plain name when not archived', () => {
      const result = transformNameWithArchive({
        name: 'New York',
        removed: false,
      })
      expect(result.nameWithArchive).toBe('New York')
    })

    it('appends (archived) when item is removed', () => {
      const result = transformNameWithArchive({
        name: 'Old Office',
        removed: true,
      })
      expect(result.nameWithArchive).toBe('Old Office (archived)')
    })
  })

  describe('transformLocation', () => {
    it('transforms server location to client format', () => {
      const loc = {
        id: 1,
        parentId: 0,
        name: 'Main Office',
        objOrder: 1,
        description: 'HQ',
        barCodePrefix: 'MO',
        disabled: false,
        removed: false,
        deleteableOob: true,
        updatebleOob: true,
        latitude: 40.7128,
        longitude: -74.006,
      }

      const result = transformLocation(loc)

      expect(result).toMatchObject({
        id: 1,
        parentId: 0,
        value: 1,
        label: 'Main Office',
        order: 1,
        name: 'Main Office',
        description: 'HQ',
        barCodePrefix: 'MO',
        disabled: false,
        archived: false,
        children: [],
        canDelete: true,
        canEdit: true,
        latitude: 40.7128,
        longitude: -74.006,
      })
    })

    it('shows (archived) suffix for removed locations', () => {
      const loc = { id: 1, name: 'Old Office', removed: true }
      const result = transformLocation(loc)
      expect(result.name).toBe('Old Office (archived)')
      expect(result.label).toBe('Old Office (archived)')
    })
  })

  describe('transformLocationForServer', () => {
    it('transforms client location to server format', () => {
      const result = transformLocationForServer({
        parentId: 0,
        name: 'Branch',
        description: 'Branch office',
        barCodePrefix: 'BR',
        latitude: 51.5074,
        longitude: -0.1278,
      })

      expect(result).toEqual({
        parentId: 0,
        name: 'Branch',
        description: 'Branch office',
        barCodePrefix: 'BR',
        latitude: 51.5074,
        longitude: -0.1278,
      })
    })
  })

  describe('transformLocationRecursive', () => {
    it('transforms a nested location tree', () => {
      const tree = [
        {
          node: { id: 1, name: 'Country', objOrder: 1 },
          childrens: [
            {
              node: { id: 2, name: 'City', objOrder: 1 },
              childrens: [],
            },
          ],
        },
      ]

      const result = transformLocationRecursive(tree)
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(1)
      expect(result[0].children).toHaveLength(1)
      expect(result[0].children[0].id).toBe(2)
    })
  })
})

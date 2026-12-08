import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

import {
  transformCategory,
  transformCategoryRecursive,
  transformPrefixInfo,
  transformCategoryConfig,
  transformCategoryConfigForServer,
  transformPrefixInfoForServer,
} from '@data/category'

describe('category.js', () => {
  describe('transformCategory', () => {
    it('transforms server category to client format', () => {
      const serverCategory = {
        id: 1,
        name: 'Hardware',
        description: 'Hardware issues',
        disabled: false,
        deleteableOob: true,
        removed: false,
        updatebleOob: true,
        parentId: 0,
        categoryPrefix: 'HW',
        objOrder: 1,
        requesterGroupIds: [1, 2],
        companyIds: [10],
        companyWisePrefix: [{ companyId: 10, prefixValue: 'HW-C' }],
        accessLevel: 'public',
        colourCode: '#FF0000',
      }

      const result = transformCategory(serverCategory)

      expect(result).toMatchObject({
        id: 1,
        value: 1,
        label: 'Hardware',
        name: 'Hardware',
        description: 'Hardware issues',
        disabled: false,
        canDelete: true,
        archived: false,
        canEdit: true,
        parentId: 0,
        categoryPrefix: 'HW',
        order: 1,
        children: [],
        requesterGroupIds: [1, 2],
        companyIds: [10],
        accessLevel: 'public',
        color: '#FF0000',
      })
    })

    it('maps removed to archived', () => {
      expect(transformCategory({ removed: true }).archived).toBe(true)
    })

    it('initializes children as empty array', () => {
      expect(transformCategory({}).children).toEqual([])
    })

    it('transforms companyWisePrefix with generateId', () => {
      const cat = {
        companyWisePrefix: [{ companyId: 1, prefixValue: 'A' }],
      }
      const result = transformCategory(cat)
      expect(result.companyWisePrefix).toEqual([
        { guid: 'mock-guid', companyId: 1, prefixValue: 'A' },
      ])
    })

    it('handles null/undefined companyWisePrefix', () => {
      const result = transformCategory({ companyWisePrefix: null })
      expect(result.companyWisePrefix).toEqual([])
    })
  })

  describe('transformCategoryRecursive', () => {
    it('transforms a nested category tree', () => {
      const tree = [
        {
          node: {
            id: 1,
            name: 'Root',
            objOrder: 1,
            companyWisePrefix: [],
          },
          childrens: [
            {
              node: {
                id: 2,
                name: 'Child',
                objOrder: 1,
                companyWisePrefix: [],
              },
              childrens: [],
            },
          ],
        },
      ]

      const result = transformCategoryRecursive(tree)
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(1)
      expect(result[0].children).toHaveLength(1)
      expect(result[0].children[0].id).toBe(2)
    })
  })

  describe('transformPrefixInfo', () => {
    it('transforms prefix info with guid', () => {
      const result = transformPrefixInfo({ companyId: 5, prefixValue: 'PFX' })
      expect(result).toEqual({
        guid: 'mock-guid',
        companyId: 5,
        prefixValue: 'PFX',
      })
    })

    it('defaults prefixValue to empty string', () => {
      const result = transformPrefixInfo({ companyId: 5 })
      expect(result.prefixValue).toBe('')
    })
  })

  describe('transformPrefixInfoForServer', () => {
    it('strips guid from prefix info', () => {
      const result = transformPrefixInfoForServer({
        companyId: 5,
        prefixValue: 'PFX',
        guid: 'some-guid',
      })
      expect(result).toEqual({ companyId: 5, prefixValue: 'PFX' })
    })
  })

  describe('transformCategoryConfig', () => {
    it('transforms category config', () => {
      const config = {
        id: 1,
        allowedRequestLeafNode: true,
        allowedProblemLeafNode: false,
        allowedAssetLeafNode: true,
        allowedChangeLeafNode: false,
        allowedReleaseLeafNode: true,
        reportHierarchy: 'flat',
        categoryPrefix: 'CAT',
      }

      const result = transformCategoryConfig(config)
      expect(result).toEqual(config)
    })
  })

  describe('transformCategoryConfigForServer', () => {
    it('transforms config for server, including companyWisePrefix', () => {
      const config = {
        allowedRequestLeafNode: true,
        allowedProblemLeafNode: false,
        allowedAssetLeafNode: true,
        allowedChangeLeafNode: false,
        allowedReleaseLeafNode: true,
        reportHierarchy: 'flat',
        categoryPrefix: 'CAT',
        requesterGroupIds: [1],
        companyIds: [2],
        companyWisePrefix: [{ guid: 'g1', companyId: 2, prefixValue: 'CP' }],
      }

      const result = transformCategoryConfigForServer(config)
      expect(result.companyWisePrefix).toEqual([{ companyId: 2, prefixValue: 'CP' }])
      expect(result.requesterGroupIds).toEqual([1])
    })

    it('handles empty companyWisePrefix', () => {
      const result = transformCategoryConfigForServer({
        companyWisePrefix: [],
      })
      expect(result.companyWisePrefix).toEqual([])
    })
  })
})

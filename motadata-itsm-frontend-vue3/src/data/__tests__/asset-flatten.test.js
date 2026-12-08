import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../asset', () => ({
  transformProperties: vi.fn((list) => {
    // Return a simple object keyed by group name for test determinism
    const result = {}
    list.forEach((group) => {
      result[group.name || 'group'] = group
    })
    return result
  }),
  transformDiscoveryComponentRestProperties: vi.fn((list) => {
    const result = {}
    list.forEach((item, idx) => {
      result[`discovery_${idx}`] = item
    })
    return result
  }),
}))

import { flattenAssetItem, flattenAssetItems } from '../asset-flatten'
import { transformProperties, transformDiscoveryComponentRestProperties } from '../asset'

describe('asset-flatten', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('flattenAssetItem', () => {
    it('returns non-object values as-is', () => {
      expect(flattenAssetItem(null)).toBeNull()
      expect(flattenAssetItem(undefined)).toBeUndefined()
      expect(flattenAssetItem(42)).toBe(42)
      expect(flattenAssetItem('string')).toBe('string')
    })

    it('returns empty object as-is when item has no assetRest', () => {
      const item = { id: 1 }
      const result = flattenAssetItem(item)
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('spreads assetRest properties onto result', () => {
      const item = {
        id: 1,
        assetRest: {
          name: 'Server',
          serialNumber: 'SN-001',
        },
      }
      const result = flattenAssetItem(item)
      expect(result.name).toBe('Server')
      expect(result.serialNumber).toBe('SN-001')
    })

    it('spreads fieldValueDetails from assetRest', () => {
      const item = {
        id: 1,
        assetRest: {
          fieldValueDetails: { customField: 'value1' },
        },
      }
      const result = flattenAssetItem(item)
      expect(result.customField).toBe('value1')
    })

    it('spreads fieldValueDetailsForAssetType from assetRest', () => {
      const item = {
        id: 1,
        assetRest: {
          fieldValueDetailsForAssetType: { assetTypeField: 'typeVal' },
        },
      }
      const result = flattenAssetItem(item)
      expect(result.assetTypeField).toBe('typeVal')
    })

    it('calls transformProperties when assetPropertyGroupRestList present in assetRest', () => {
      const propsList = [{ name: 'hardware_group', properties: [] }]
      const item = {
        id: 1,
        assetRest: { assetPropertyGroupRestList: propsList },
      }
      flattenAssetItem(item)
      expect(transformProperties).toHaveBeenCalledWith(propsList)
    })

    it('calls transformProperties when assetPropertyGroupRestList present directly on item', () => {
      const propsList = [{ name: 'hw_group', properties: [] }]
      const item = { id: 1, assetPropertyGroupRestList: propsList }
      flattenAssetItem(item)
      expect(transformProperties).toHaveBeenCalledWith(propsList)
    })

    it('calls transformDiscoveryComponentRestProperties when discoveryComponentRestList present in assetRest', () => {
      const discoveryList = [{ componentName: 'CPU' }]
      const item = {
        id: 1,
        assetRest: { discoveryComponentRestList: discoveryList },
      }
      flattenAssetItem(item)
      expect(transformDiscoveryComponentRestProperties).toHaveBeenCalledWith(discoveryList)
    })

    it('calls transformDiscoveryComponentRestProperties when discoveryComponentRestList present on item', () => {
      const discoveryList = [{ componentName: 'RAM' }]
      const item = { id: 1, discoveryComponentRestList: discoveryList }
      flattenAssetItem(item)
      expect(transformDiscoveryComponentRestProperties).toHaveBeenCalledWith(discoveryList)
    })

    it('does not call transformProperties when no assetPropertyGroupRestList', () => {
      const item = { id: 1, assetRest: {} }
      flattenAssetItem(item)
      expect(transformProperties).not.toHaveBeenCalled()
    })

    it('does not call transformDiscoveryComponentRestProperties when no discoveryComponentRestList', () => {
      const item = { id: 1, assetRest: {} }
      flattenAssetItem(item)
      expect(transformDiscoveryComponentRestProperties).not.toHaveBeenCalled()
    })

    it('item properties take precedence over assetRest properties (item spread last)', () => {
      const item = {
        id: 1,
        name: 'Item Name',
        assetRest: { name: 'Rest Name', serial: 'S1' },
      }
      const result = flattenAssetItem(item)
      // item spread is last, so item.name wins
      expect(result.name).toBe('Item Name')
      expect(result.serial).toBe('S1')
    })

    it('uses item.fieldValueDetails when assetRest has none', () => {
      const item = {
        id: 1,
        fieldValueDetails: { directField: 'direct' },
      }
      const result = flattenAssetItem(item)
      expect(result.directField).toBe('direct')
    })

    it('uses item.fieldValueDetailsForAssetType when assetRest has none', () => {
      const item = {
        id: 2,
        fieldValueDetailsForAssetType: { directTypeField: 'typeValue' },
      }
      const result = flattenAssetItem(item)
      expect(result.directTypeField).toBe('typeValue')
    })

    it('handles item with all nested structures', () => {
      const item = {
        id: 10,
        topLevelProp: 'top',
        assetRest: {
          name: 'Full Asset',
          fieldValueDetails: { cf1: 'v1' },
          fieldValueDetailsForAssetType: { cf2: 'v2' },
          assetPropertyGroupRestList: [{ name: 'grp', props: [] }],
          discoveryComponentRestList: [{ comp: 'cpu' }],
        },
      }
      const result = flattenAssetItem(item)
      expect(result.name).toBe('Full Asset')
      expect(result.cf1).toBe('v1')
      expect(result.cf2).toBe('v2')
      expect(result.topLevelProp).toBe('top')
    })
  })

  describe('flattenAssetItems', () => {
    it('maps array through flattenAssetItem', () => {
      const items = [{ id: 1 }, { id: 2 }]
      const result = flattenAssetItems(items)
      expect(result).toHaveLength(2)
      expect(result[0].id).toBe(1)
      expect(result[1].id).toBe(2)
    })

    it('returns non-array values as-is', () => {
      expect(flattenAssetItems(null)).toBeNull()
      expect(flattenAssetItems(undefined)).toBeUndefined()
      expect(flattenAssetItems('string')).toBe('string')
      expect(flattenAssetItems(42)).toBe(42)
    })

    it('handles empty array', () => {
      const result = flattenAssetItems([])
      expect(result).toEqual([])
    })

    it('flattens each item individually', () => {
      const items = [
        { id: 1, assetRest: { name: 'Item1' } },
        { id: 2, assetRest: { name: 'Item2' } },
      ]
      const result = flattenAssetItems(items)
      expect(result[0].name).toBe('Item1')
      expect(result[1].name).toBe('Item2')
    })
  })
})

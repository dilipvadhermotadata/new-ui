import { describe, it, expect, vi } from 'vitest'

vi.mock('@src/data/category.js', () => ({
  transformPrefixInfo: (d) => ({ ...d, transformed: true }),
  transformPrefixInfoForServer: (d) => ({ ...d, forServer: true }),
}))

import { transformHierarchyConfig, transformHierarchyConfigForServer } from '../hierarchy-config'

describe('hierarchy-config', () => {
  const sampleConfig = {
    id: 1,
    allowedRequestLeafNode: true,
    allowedProblemLeafNode: false,
    allowedChangeLeafNode: true,
    allowedReleaseLeafNode: false,
    allowedAssetLeafNode: true,
    reportHierarchy: 'category',
    requestDefaultCategoryPrefix: 'REQ',
    companyWisePrefix: [{ id: 1 }],
    requestStartingNumber: 1,
    requestNumberPadding: 5,
    curruentRequestNumber: 100,
  }

  it('transformHierarchyConfig returns correct shape', () => {
    const result = transformHierarchyConfig(sampleConfig)
    expect(result.id).toBe(1)
    expect(result.allowedRequestLeafNode).toBe(true)
    expect(result.reportHierarchy).toBe('category')
    expect(result.companyWisePrefix).toHaveLength(1)
    expect(result.companyWisePrefix[0].transformed).toBe(true)
  })

  it('transformHierarchyConfigForServer uppercases prefix', () => {
    const result = transformHierarchyConfigForServer({ ...sampleConfig, requestDefaultCategoryPrefix: 'req' })
    expect(result.requestDefaultCategoryPrefix).toBe('REQ')
  })

  it('transformHierarchyConfigForServer excludes id', () => {
    const result = transformHierarchyConfigForServer(sampleConfig)
    expect(result.id).toBeUndefined()
  })

  it('transformHierarchyConfigForServer handles empty companyWisePrefix', () => {
    const result = transformHierarchyConfigForServer({ ...sampleConfig, companyWisePrefix: null })
    expect(result.companyWisePrefix).toEqual([])
  })

  it('transformHierarchyConfig maps categoryPrefixList and applies transformPrefixInfo on companyWisePrefix', () => {
    const config = {
      ...sampleConfig,
      categoryPrefixList: [
        {
          managedModel: 'request',
          defaultCategoryPrefix: 'REQ',
          startingNumber: 1,
          numberPadding: 4,
          companyWisePrefix: [{ id: 10, prefix: 'C-REQ' }],
          currentTicketNumber: 5,
        },
      ],
    }
    const result = transformHierarchyConfig(config)
    expect(result.categoryPrefixList).toHaveLength(1)
    expect(result.categoryPrefixList[0].managedModel).toBe('request')
    expect(result.categoryPrefixList[0].companyWisePrefix[0].transformed).toBe(true)
    expect(result.categoryPrefixList[0].currentTicketNumber).toBe(5)
  })

  it('transformHierarchyConfig defaults currentTicketNumber to 0 when missing', () => {
    const config = {
      ...sampleConfig,
      categoryPrefixList: [
        {
          managedModel: 'problem',
          defaultCategoryPrefix: 'PRB',
          startingNumber: 1,
          numberPadding: 4,
          companyWisePrefix: [],
        },
      ],
    }
    const result = transformHierarchyConfig(config)
    expect(result.categoryPrefixList[0].currentTicketNumber).toBe(0)
  })

  it('transformHierarchyConfig handles empty categoryPrefixList', () => {
    const result = transformHierarchyConfig({ ...sampleConfig, categoryPrefixList: null })
    expect(result.categoryPrefixList).toEqual([])
  })

  it('transformHierarchyConfig handles empty companyWisePrefix in categoryPrefixList item', () => {
    const config = {
      ...sampleConfig,
      categoryPrefixList: [
        {
          managedModel: 'change',
          defaultCategoryPrefix: 'CHG',
          startingNumber: 1,
          numberPadding: 3,
          companyWisePrefix: null,
          currentTicketNumber: 2,
        },
      ],
    }
    const result = transformHierarchyConfig(config)
    expect(result.categoryPrefixList[0].companyWisePrefix).toEqual([])
  })

  it('transformHierarchyConfigForServer maps categoryPrefixList with uppercase prefix', () => {
    const config = {
      ...sampleConfig,
      categoryPrefixList: [
        {
          managedModel: 'request',
          defaultCategoryPrefix: 'req',
          startingNumber: 1,
          numberPadding: 4,
          companyWisePrefix: [{ id: 10 }],
          currentTicketNumber: 3,
        },
      ],
    }
    const result = transformHierarchyConfigForServer(config)
    expect(result.categoryPrefixList[0].defaultCategoryPrefix).toBe('REQ')
    expect(result.categoryPrefixList[0].companyWisePrefix[0].forServer).toBe(true)
  })

  it('transformHierarchyConfigForServer handles null categoryPrefixList', () => {
    const result = transformHierarchyConfigForServer({ ...sampleConfig, categoryPrefixList: null })
    expect(result.categoryPrefixList).toEqual([])
  })

  it('transformHierarchyConfigForServer handles null defaultCategoryPrefix in category item', () => {
    const config = {
      ...sampleConfig,
      categoryPrefixList: [
        {
          managedModel: 'problem',
          defaultCategoryPrefix: null,
          startingNumber: 1,
          numberPadding: 4,
          companyWisePrefix: [],
          currentTicketNumber: 0,
        },
      ],
    }
    const result = transformHierarchyConfigForServer(config)
    expect(result.categoryPrefixList[0].defaultCategoryPrefix).toBe('')
  })

  it('transformHierarchyConfigForServer handles null requestDefaultCategoryPrefix', () => {
    const result = transformHierarchyConfigForServer({ ...sampleConfig, requestDefaultCategoryPrefix: null })
    expect(result.requestDefaultCategoryPrefix).toBe('')
  })

  it('transformHierarchyConfig carries through all numeric fields', () => {
    const result = transformHierarchyConfig(sampleConfig)
    expect(result.requestStartingNumber).toBe(1)
    expect(result.requestNumberPadding).toBe(5)
    expect(result.curruentRequestNumber).toBe(100)
  })

  it('transformHierarchyConfigForServer carries through all numeric fields', () => {
    const result = transformHierarchyConfigForServer(sampleConfig)
    expect(result.requestStartingNumber).toBe(1)
    expect(result.requestNumberPadding).toBe(5)
    expect(result.curruentRequestNumber).toBe(100)
  })
})

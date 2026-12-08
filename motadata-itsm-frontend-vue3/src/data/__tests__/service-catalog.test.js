import { describe, it, expect, vi } from 'vitest'

vi.mock('../attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn((ref) => `https://cdn.example.com/${ref}`),
}))

import { transformServiceCatalogForServer, transformServiceCatalog } from '../service-catalog'

describe('service-catalog', () => {
  describe('transformServiceCatalog', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 1,
        name: 'IT Support',
        serviceCatalogStatus: 'active',
        details: 'IT support service',
        categoryId: 5,
        currencyId: 2,
        requesterGroupIds: [1, 2],
        requesterIds: [5501],
        companyIds: [10],
        subject: 'Support Request',
        amount: 100,
        showInCustomerPortalAmount: true,
        removed: false,
        serviceCatalogImage: { refFileName: 'image.png' },
        allowRequesterToLinkMyAsset: true,
        allowRequesterToLinkMyCi: false,
        autoLinkRequesterAsset: true,
        autoLinkRequesterCi: false,
        allowToLinkOthersAsset: false,
        allowToLinkOthersCi: false,
        customRuleEnable: true,
        accessLevel: 'public',
      }
      const result = transformServiceCatalog(input)
      expect(result).toEqual({
        id: 1,
        name: 'IT Support',
        status: 'active',
        serviceDescription: 'IT support service',
        categoryId: 5,
        currencyId: 2,
        requesterGroups: [1, 2],
        requesterUsers: [5501],
        companyIds: [10],
        subject: 'Support Request',
        amount: 100,
        showInCustomerPortalAmount: true,
        archived: false,
        imageRef: { refFileName: 'image.png' },
        image: 'https://cdn.example.com/image.png',
        allowRequesterToLinkMyAsset: true,
        allowRequesterToLinkMyCi: false,
        autoLinkRequesterAsset: true,
        autoLinkRequesterCi: false,
        allowToLinkOthersAsset: false,
        allowToLinkOthersCi: false,
        customRuleEnable: true,
        accessLevel: 'public',
      })
    })

    it('sets imageRef to null and image to placeholder when no image', () => {
      const input = {
        id: 2,
        serviceCatalogImage: {},
      }
      const result = transformServiceCatalog(input)
      expect(result.imageRef).toBeNull()
      expect(result.image).toBe('/service-placeholder-1.png')
    })

    it('sets imageRef to null when serviceCatalogImage is null', () => {
      const input = {
        id: 3,
        serviceCatalogImage: null,
      }
      const result = transformServiceCatalog(input)
      expect(result.imageRef).toBeNull()
      expect(result.image).toBe('/service-placeholder-1.png')
    })

    it('maps serviceCatalogStatus to status and details to serviceDescription', () => {
      const input = {
        serviceCatalogStatus: 'draft',
        details: 'My description',
      }
      const result = transformServiceCatalog(input)
      expect(result.status).toBe('draft')
      expect(result.serviceDescription).toBe('My description')
    })
  })

  describe('transformServiceCatalogForServer', () => {
    it('transforms all fields for server', () => {
      const input = {
        name: 'IT Support',
        status: 'active',
        serviceDescription: 'IT support',
        categoryId: 5,
        currencyId: 2,
        requesterGroups: [1, 2],
        requesterUsers: [5501],
        companyIds: [10],
        subject: 'Support Request',
        amount: 100,
        showInCustomerPortalAmount: true,
        imageRef: { refFileName: 'image.png' },
        allowRequesterToLinkMyAsset: true,
        allowRequesterToLinkMyCi: false,
        autoLinkRequesterAsset: true,
        autoLinkRequesterCi: false,
        allowToLinkOthersAsset: false,
        allowToLinkOthersCi: false,
        customRuleEnable: true,
        accessLevel: 'public',
      }
      const result = transformServiceCatalogForServer(input)
      expect(result).toEqual({
        name: 'IT Support',
        serviceCatalogStatus: 'active',
        details: 'IT support',
        categoryId: 5,
        currencyId: 2,
        requesterGroupIds: [1, 2],
        requesterIds: [5501],
        companyIds: [10],
        subject: 'Support Request',
        amount: 100,
        showInCustomerPortalAmount: true,
        serviceCatalogImage: { refFileName: 'image.png' },
        allowRequesterToLinkMyAsset: true,
        allowRequesterToLinkMyCi: false,
        autoLinkRequesterAsset: true,
        autoLinkRequesterCi: false,
        allowToLinkOthersAsset: false,
        allowToLinkOthersCi: false,
        customRuleEnable: true,
        accessLevel: 'public',
      })
    })

    it('sets serviceCatalogImage to null when no imageRef', () => {
      const input = { imageRef: null }
      const result = transformServiceCatalogForServer(input)
      expect(result.serviceCatalogImage).toBeNull()
    })

    it('maps status to serviceCatalogStatus', () => {
      const input = { status: 'draft' }
      const result = transformServiceCatalogForServer(input)
      expect(result.serviceCatalogStatus).toBe('draft')
    })

    it('maps serviceDescription to details', () => {
      const input = { serviceDescription: 'My description' }
      const result = transformServiceCatalogForServer(input)
      expect(result.details).toBe('My description')
    })

    it('maps requesterGroups to requesterGroupIds', () => {
      const input = { requesterGroups: [3, 4] }
      const result = transformServiceCatalogForServer(input)
      expect(result.requesterGroupIds).toEqual([3, 4])
    })
  })

  describe('transformServiceCatalog - additional edge cases', () => {
    it('maps archived from removed', () => {
      const result = transformServiceCatalog({ removed: true })
      expect(result.archived).toBe(true)
    })

    it('maps companyIds', () => {
      const result = transformServiceCatalog({ companyIds: [5, 6] })
      expect(result.companyIds).toEqual([5, 6])
    })

    it('maps customRuleEnable and accessLevel', () => {
      const result = transformServiceCatalog({ customRuleEnable: false, accessLevel: 'restricted' })
      expect(result.customRuleEnable).toBe(false)
      expect(result.accessLevel).toBe('restricted')
    })

    it('maps all asset linking flags', () => {
      const result = transformServiceCatalog({
        allowRequesterToLinkMyAsset: true,
        allowRequesterToLinkMyCi: true,
        autoLinkRequesterAsset: false,
        autoLinkRequesterCi: false,
        allowToLinkOthersAsset: true,
        allowToLinkOthersCi: true,
      })
      expect(result.allowRequesterToLinkMyAsset).toBe(true)
      expect(result.allowToLinkOthersAsset).toBe(true)
    })
  })
})

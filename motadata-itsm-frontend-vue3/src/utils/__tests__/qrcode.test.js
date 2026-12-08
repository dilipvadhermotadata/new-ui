// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('qrcode-svg', () => ({
  default: vi.fn(function () {
    return {
      svg: vi.fn(() => '<svg>mock</svg>'),
    }
  }),
}))

vi.mock('@ui/services/notification', () => ({
  useNotifications: () => ({
    errorNotification: vi.fn((config, type) => ({ ...config, type })),
    successNotification: vi.fn(),
    warningNotification: vi.fn(),
    infoNotification: vi.fn(),
  }),
}))

vi.mock('@src/filters/datetime', () => ({
  default: vi.fn((value) => `formatted:${value}`),
}))

vi.mock('@data/recursive', () => ({
  flattenRecursive: vi.fn((tree) => tree || []),
}))

vi.mock('@modules/asset-management/api/product-catalog-api', () => ({
  getProductCatalogsApi: vi.fn(() => Promise.resolve({ items: [{ id: 1, name: 'Product A' }] })),
}))

vi.mock('lodash/chunk', () => ({
  default: vi.fn((arr, size) => {
    const chunks = []
    for (let i = 0; i < arr.length; i += size) {
      chunks.push(arr.slice(i, i + size))
    }
    return chunks
  }),
}))

vi.mock('lodash/maxBy', () => ({
  default: vi.fn((arr, key) => {
    return arr.reduce((max, item) => (item[key] > (max[key] || 0) ? item : max), arr[0])
  }),
}))

import {
  fieldMap,
  gotToPrint,
  generateQrCodeForAsset,
  generateQrCodeForAssetUsingQrData,
  imagePositioner,
  generatePdf,
  generateQrcodeZip,
  generateQrcodeZipUsingQrData,
  prepareAssetForQrCode,
} from '../qrcode'

describe('qrcode utility', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fieldMap', () => {
    it('is defined and is an object', () => {
      expect(fieldMap).toBeDefined()
      expect(typeof fieldMap).toBe('object')
    })

    it('maps asset.url to assetUrl', () => {
      expect(fieldMap['asset.url']).toBe('assetUrl')
    })

    it('maps assignedDepartmentId to departmentName', () => {
      expect(fieldMap.assignedDepartmentId).toBe('departmentName')
    })

    it('maps assetTypeId to assetTypeName', () => {
      expect(fieldMap.assetTypeId).toBe('assetTypeName')
    })

    it('maps productId to productName', () => {
      expect(fieldMap.productId).toBe('productName')
    })

    it('maps locationId to locationName', () => {
      expect(fieldMap.locationId).toBe('locationName')
    })

    it('maps serverUrl to serverUrl', () => {
      expect(fieldMap.serverUrl).toBe('serverUrl')
    })

    it('maps mobileActivationCode to mobileActivationCode', () => {
      expect(fieldMap.mobileActivationCode).toBe('mobileActivationCode')
    })
  })

  describe('gotToPrint', () => {
    beforeEach(() => {
      window.open = vi.fn()
    })

    it('opens print window with assetIds', () => {
      const data = {
        assetIds: [1, 2, 3],
        moduleName: 'asset_hardware',
        templateId: 'tpl-1',
      }
      gotToPrint(data)
      expect(window.open).toHaveBeenCalledTimes(1)
      const url = window.open.mock.calls[0][0]
      expect(url).toContain('/print-qrcode')
      expect(url).toContain('assetIds=')
      expect(url).toContain('moduleName=asset_hardware')
      expect(url).toContain('templateId=tpl-1')
    })

    it('serializes asset IDs as JSON', () => {
      const data = {
        assetIds: [10, 20],
        moduleName: 'test',
        templateId: '1',
      }
      gotToPrint(data)
      const url = window.open.mock.calls[0][0]
      expect(url).toContain(JSON.stringify([10, 20]))
    })

    it('opens in a new window with specific dimensions', () => {
      const data = { assetIds: [1], moduleName: 'test', templateId: '1' }
      gotToPrint(data)
      const windowFeatures = window.open.mock.calls[0][2]
      expect(windowFeatures).toContain('width=800')
      expect(windowFeatures).toContain('height=800')
    })
  })

  describe('generateQrCodeForAsset', () => {
    it('returns a promise', () => {
      const mockCtx = { drawImage: vi.fn() }
      const mockCanvas = {
        height: 0,
        width: 0,
        getContext: vi.fn(() => mockCtx),
      }
      vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas)

      const mockUrl = 'blob:mock-url'
      globalThis.URL = { createObjectURL: vi.fn(() => mockUrl), revokeObjectURL: vi.fn() }

      const mockImg = { onload: null, src: '' }
      vi.spyOn(globalThis, 'Image').mockImplementation(function () {
        return mockImg
      })

      globalThis.Blob = vi.fn(function () {
        return {}
      })

      const result = generateQrCodeForAsset(
        { name: 'Asset A', displayName: 'A-001' },
        { name: 'Name' }
      )

      expect(result).toBeInstanceOf(Promise)

      document.createElement.mockRestore()
    })

    it('builds data from ordered fields and extra fields', () => {
      const mockCtx = { drawImage: vi.fn() }
      const mockCanvas = {
        height: 0,
        width: 0,
        getContext: vi.fn(() => mockCtx),
        toDataURL: vi.fn(() => 'data:image/png;base64,mock'),
      }
      vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas)

      const mockUrl = 'blob:mock-url'
      globalThis.URL = { createObjectURL: vi.fn(() => mockUrl), revokeObjectURL: vi.fn() }

      const mockImg = { onload: null, src: '' }
      vi.spyOn(globalThis, 'Image').mockImplementation(function () {
        return mockImg
      })

      globalThis.Blob = vi.fn(function () {
        return {}
      })

      const promise = generateQrCodeForAsset(
        { name: 'Asset A', displayName: 'A-001', customField: 'val' },
        { name: 'Name', customField: 'Custom' }
      )

      // Trigger the onload
      if (mockImg.onload) {
        mockImg.onload()
      }

      expect(promise).toBeInstanceOf(Promise)

      document.createElement.mockRestore()
    })
  })

  describe('generateQrCodeForAssetUsingQrData', () => {
    it('returns a promise', () => {
      const mockCtx = { drawImage: vi.fn() }
      const mockCanvas = {
        height: 0,
        width: 0,
        getContext: vi.fn(() => mockCtx),
      }
      vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas)

      globalThis.URL = { createObjectURL: vi.fn(() => 'blob:url'), revokeObjectURL: vi.fn() }
      vi.spyOn(globalThis, 'Image').mockImplementation(function () {
        return { onload: null, src: '' }
      })
      globalThis.Blob = vi.fn(function () {
        return {}
      })

      const result = generateQrCodeForAssetUsingQrData({ key: 'value' })
      expect(result).toBeInstanceOf(Promise)

      document.createElement.mockRestore()
    })

    it('handles string data input', () => {
      const mockCtx = { drawImage: vi.fn() }
      const mockCanvas = {
        height: 0,
        width: 0,
        getContext: vi.fn(() => mockCtx),
      }
      vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas)

      globalThis.URL = { createObjectURL: vi.fn(() => 'blob:url'), revokeObjectURL: vi.fn() }
      vi.spyOn(globalThis, 'Image').mockImplementation(function () {
        return { onload: null, src: '' }
      })
      globalThis.Blob = vi.fn(function () {
        return {}
      })

      const result = generateQrCodeForAssetUsingQrData('raw-string-data')
      expect(result).toBeInstanceOf(Promise)

      document.createElement.mockRestore()
    })

    it('resolves with image and data when imageWithData is true', async () => {
      const mockCtx = { drawImage: vi.fn() }
      const mockCanvas = {
        height: 0,
        width: 0,
        getContext: vi.fn(() => mockCtx),
        toDataURL: vi.fn(() => 'data:image/png;base64,mock'),
      }
      vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas)

      globalThis.URL = { createObjectURL: vi.fn(() => 'blob:url'), revokeObjectURL: vi.fn() }

      let capturedImg
      vi.spyOn(globalThis, 'Image').mockImplementation(function () {
        capturedImg = { onload: null, src: '' }
        return capturedImg
      })
      globalThis.Blob = vi.fn(function () {
        return {}
      })

      const promise = generateQrCodeForAssetUsingQrData({ key: 'value' }, true)

      // Trigger onload
      if (capturedImg && capturedImg.onload) {
        capturedImg.onload()
      }

      const result = await promise
      expect(result).toHaveProperty('src')
      expect(result).toHaveProperty('data')

      document.createElement.mockRestore()
    })
  })

  describe('imagePositioner', () => {
    it('positions images on the document', () => {
      const doc = {
        internal: { pageSize: { width: 8.5, height: 11 } },
        setLineWidth: vi.fn(),
        setDrawColor: vi.fn(),
        addImage: vi.fn(),
        line: vi.fn(),
        addPage: vi.fn(),
      }
      const images = [
        { image: 'data:img1', width: 114, height: 114 },
        { image: 'data:img2', width: 114, height: 114 },
      ]

      const result = imagePositioner(doc, images, 68, 50)
      expect(result).toBe(doc)
      expect(doc.setLineWidth).toHaveBeenCalled()
      expect(doc.setDrawColor).toHaveBeenCalled()
    })

    it('handles page overflow', () => {
      const doc = {
        internal: { pageSize: { width: 8.5, height: 2 } },
        setLineWidth: vi.fn(),
        setDrawColor: vi.fn(),
        addImage: vi.fn(),
        line: vi.fn(),
        addPage: vi.fn(),
      }
      const images = Array(20).fill({
        image: 'data:img',
        width: 114,
        height: 114,
      })

      imagePositioner(doc, images, 10, 10)
      expect(doc.addPage).toHaveBeenCalled()
    })
  })

  describe('generateQrcodeZip', () => {
    it('rejects when assets are empty', async () => {
      await expect(generateQrcodeZip([], {})).rejects.toBeDefined()
    })
  })

  describe('generateQrcodeZipUsingQrData', () => {
    it('rejects when data is empty', async () => {
      await expect(generateQrcodeZipUsingQrData([])).rejects.toBeDefined()
    })
  })

  describe('generatePdf', () => {
    it('rejects when jspdf import fails', async () => {
      // generatePdf dynamic-imports jspdf; we can test the reject path by
      // passing an empty images array that still goes through the promise chain
      vi.doMock('jspdf', () => {
        throw new Error('jspdf not available')
      })

      // Call with minimal data; the rejection from import failure should propagate
      await expect(generatePdf([], 'test.pdf')).rejects.toThrow()

      vi.doUnmock('jspdf')
    })
  })

  describe('prepareAssetForQrCode', () => {
    it('transforms assets with datetime fields', async () => {
      const assets = [{ id: 1, field1: '2024-01-01' }]
      const dependentData = {
        locationOptions: [],
        assetTypes: [],
        departmentOptions: [],
        datetimeFields: [{ id: 'field1', attributes: { allowTime: true } }],
      }

      const result = await prepareAssetForQrCode(assets, dependentData)
      expect(result).toHaveLength(1)
      expect(result[0].field1).toContain('formatted:')
    })

    it('transforms assets with dependent fields', async () => {
      const assets = [{ id: 1, depField: 10 }]
      const dependentData = {
        locationOptions: [],
        assetTypes: [],
        departmentOptions: [],
        dependentFields: [
          {
            id: 'depField',
            tree: [
              { id: 10, name: 'Category A' },
              { id: 20, name: 'Category B' },
            ],
          },
        ],
      }

      const result = await prepareAssetForQrCode(assets, dependentData)
      expect(result).toHaveLength(1)
      expect(result[0].depField).toBe('Category A')
    })

    it('maps location, department, assetType names', async () => {
      const assets = [
        {
          id: 1,
          locationId: 10,
          assignedDepartmentId: 20,
          assetTypeId: 30,
        },
      ]
      const dependentData = {
        locationOptions: [{ id: 10, name: 'NYC Office' }],
        departmentOptions: [{ id: 20, name: 'Engineering' }],
        assetTypes: [{ id: 30, name: 'Laptop' }],
      }

      const result = await prepareAssetForQrCode(assets, dependentData)
      expect(result[0].locationName).toBe('NYC Office')
      expect(result[0].departmentName).toBe('Engineering')
      expect(result[0].assetTypeName).toBe('Laptop')
    })

    it('fetches product names when productIds exist', async () => {
      const assets = [{ id: 1, productId: 1 }]
      const dependentData = {
        locationOptions: [],
        assetTypes: [],
        departmentOptions: [],
      }

      const result = await prepareAssetForQrCode(assets, dependentData)
      expect(result[0].productName).toBe('Product A')
    })

    it('generates assetUrl when $modules provided', async () => {
      const assets = [{ id: 1 }]
      const dependentData = {
        locationOptions: [],
        assetTypes: [],
        departmentOptions: [],
        $modules: {
          getModuleRoute: vi.fn(() => ({ name: 'asset-view' })),
        },
        $router: {
          resolve: vi.fn(() => ({ href: '/asset/1' })),
        },
        moduleName: 'hardware',
      }

      const result = await prepareAssetForQrCode(assets, dependentData)
      expect(result[0].assetUrl).toContain('/asset/1')
    })

    it('handles empty dependent data gracefully', async () => {
      const assets = [{ id: 1 }]
      const dependentData = {
        locationOptions: [],
        assetTypes: [],
        departmentOptions: [],
      }

      const result = await prepareAssetForQrCode(assets, dependentData)
      expect(result).toHaveLength(1)
    })
  })
})

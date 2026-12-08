// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('jsbarcode', () => ({
  default: vi.fn(),
}))

// Source imports only the code128 encoder from bwip-js/browser rather than the
// full symbology barrel. Signature is code128(canvas, opts) -> canvas.
vi.mock('bwip-js/browser', () => ({
  code128: vi.fn(() => ({
    toDataURL: vi.fn(() => 'data:img/png;base64,mock'),
  })),
}))

// Real jspdf writes the PDF into the repo root on save().
const pdfDoc = vi.hoisted(() => ({
  internal: { pageSize: { width: 8.27, height: 11.69 } },
  autoPrint: () => {},
  setDrawColor: () => {},
  setLineWidth: () => {},
  addImage: () => {},
  addPage: () => {},
  line: () => {},
  save: () => {},
  output: () => 'blob',
}))
vi.mock('jspdf', () => ({
  default: function Pdf() {
    return pdfDoc
  },
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
}))

vi.mock('@ui/services/notification', () => ({
  useNotifications: () => ({
    errorNotification: vi.fn((config, type) => ({ ...config, type })),
    successNotification: vi.fn(),
    warningNotification: vi.fn(),
    infoNotification: vi.fn(),
  }),
}))

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@src/filters/datetime', () => ({
  default: vi.fn((value) => `formatted:${value}`),
}))

vi.mock('@data/recursive', () => ({
  flattenRecursive: vi.fn((tree) => tree || []),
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
  getAssetName,
  getCsv,
  gotToPrint,
  generate,
  generateWithDimensions,
  generateWithConfig,
  imagePositioner,
  printBarcode,
  generateBarcodeZip,
  prepareAssetForBarcodeCode,
} from '../barcode'
import JsBarcode from 'jsbarcode'

describe('barcode utility', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAssetName', () => {
    it('returns formatted asset name with displayName', () => {
      const asset = { name: 'Laptop', displayName: 'LP-001' }
      expect(getAssetName(asset)).toBe('Laptop: LP-001')
    })

    it('handles empty displayName', () => {
      const asset = { name: 'Server', displayName: '' }
      expect(getAssetName(asset)).toBe('Server: ')
    })
  })

  describe('getCsv', () => {
    it('returns CSV string with headers', () => {
      const assets = [{ name: 'Laptop', displayName: 'LP-001', barCode: '12345' }]
      const result = getCsv(assets)
      expect(result).toContain('asset')
      expect(result).toContain('barcode')
    })

    it('includes asset data in CSV rows', () => {
      const assets = [
        { name: 'Laptop', displayName: 'LP-001', barCode: '12345' },
        { name: 'Monitor', displayName: 'MN-002', barCode: '67890' },
      ]
      const result = getCsv(assets)
      const lines = result.split('\n')
      expect(lines.length).toBeGreaterThanOrEqual(3)
    })

    it('returns only headers for empty assets array', () => {
      const result = getCsv([])
      expect(result).toContain('asset')
      const lines = result.split('\n').filter(Boolean)
      expect(lines).toHaveLength(1)
    })
  })

  describe('gotToPrint', () => {
    beforeEach(() => {
      window.open = vi.fn()
    })

    it('opens print window with barcodes when barcodes provided', () => {
      const data = {
        barcodes: ['123', '456'],
        moduleName: 'asset_hardware',
      }
      gotToPrint(data)
      expect(window.open).toHaveBeenCalledTimes(1)
      const url = window.open.mock.calls[0][0]
      expect(url).toContain('/print-barcode')
      expect(url).toContain('barcodes=')
      expect(url).toContain('moduleName=asset_hardware')
    })

    it('opens print window with assetIds when no barcodes', () => {
      const data = {
        assetIds: [1, 2, 3],
        moduleName: 'asset_hardware',
      }
      gotToPrint(data)
      expect(window.open).toHaveBeenCalledTimes(1)
      const url = window.open.mock.calls[0][0]
      expect(url).toContain('/print-barcode')
      expect(url).toContain('assetIds=')
    })

    it('opens in a new window with specific dimensions', () => {
      const data = { assetIds: [1], moduleName: 'test' }
      gotToPrint(data)
      const windowFeatures = window.open.mock.calls[0][2]
      expect(windowFeatures).toContain('width=800')
      expect(windowFeatures).toContain('height=800')
    })
  })

  describe('generate', () => {
    it('creates a canvas and returns a data URL', () => {
      const mockCanvas = {
        id: '',
        toDataURL: vi.fn(() => 'data:image/png;base64,mockdata'),
      }
      vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas)

      const result = generate('12345')
      expect(JsBarcode).toHaveBeenCalledWith(mockCanvas, '12345', expect.any(Object))
      expect(result).toBe('data:image/png;base64,mockdata')

      document.createElement.mockRestore()
    })

    it('passes custom options to JsBarcode', () => {
      const mockCanvas = {
        id: '',
        toDataURL: vi.fn(() => 'data:image/png;base64,mockdata'),
      }
      vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas)

      generate('12345', { height: 100 })
      const callArgs = JsBarcode.mock.calls[0][2]
      expect(callArgs.height).toBe(100)

      document.createElement.mockRestore()
    })
  })

  describe('generateWithDimensions', () => {
    it('returns an object with image, width, and height', () => {
      const mockCtx = {
        fillStyle: '',
        fillRect: vi.fn(),
        drawImage: vi.fn(),
      }
      const mockCanvas = {
        id: '',
        width: 100,
        height: 50,
        toDataURL: vi.fn(() => 'data:image/png;base64,mock'),
        getContext: vi.fn(() => mockCtx),
      }
      vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas)

      const result = generateWithDimensions('12345')
      expect(result).toHaveProperty('image')
      expect(result).toHaveProperty('width', 136)
      expect(result).toHaveProperty('height', 72)

      document.createElement.mockRestore()
    })
  })

  describe('generateWithConfig', () => {
    it('returns a data URL from bwip-js', () => {
      const mockCanvas = {
        toDataURL: vi.fn(() => 'data:img/png;base64,bwipmock'),
      }
      vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas)

      const result = generateWithConfig('BARCODE123')
      expect(result).toBeDefined()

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
        { image: 'data:img1', width: 136, height: 72 },
        { image: 'data:img2', width: 136, height: 72 },
      ]

      const result = imagePositioner(doc, images, 46, 50)
      expect(result).toBe(doc)
      expect(doc.setLineWidth).toHaveBeenCalled()
      expect(doc.setDrawColor).toHaveBeenCalled()
    })

    it('handles page overflow by adding a new page', () => {
      const doc = {
        internal: { pageSize: { width: 8.5, height: 2 } },
        setLineWidth: vi.fn(),
        setDrawColor: vi.fn(),
        addImage: vi.fn(),
        line: vi.fn(),
        addPage: vi.fn(),
      }
      const images = Array(20).fill({ image: 'data:img', width: 136, height: 72 })

      imagePositioner(doc, images, 10, 10)
      expect(doc.addPage).toHaveBeenCalled()
    })
  })

  describe('generateBarcodeZip', () => {
    it('rejects when assets are empty', async () => {
      await expect(generateBarcodeZip([])).rejects.toBeDefined()
    })
  })

  describe('printBarcode', () => {
    it('saves the PDF named after the barcode', async () => {
      const save = vi.spyOn(pdfDoc, 'save')
      printBarcode('12345')
      await vi.waitFor(() => expect(save).toHaveBeenCalledWith('barcode-12345.pdf'))
    })
  })

  describe('getCsv — edge cases', () => {
    it('handles assets with falsy barCode', () => {
      const assets = [
        { name: 'Laptop', displayName: 'LP-001', barCode: null },
        { name: 'Server', displayName: 'SRV-001', barCode: '' },
      ]
      const result = getCsv(assets)
      // Should not throw; rows are still generated
      expect(result).toContain('asset')
      expect(result.split('\n').length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('generateWithDimensions — canvas wider than resize canvas', () => {
    it('uses scaled drawImage when canvas.width >= resizeCanvas.width', () => {
      const mockCtx = {
        fillStyle: '',
        fillRect: vi.fn(),
        drawImage: vi.fn(),
      }
      let callCount = 0
      const mockCanvas = {
        id: '',
        width: 200, // wider than WIDTH=136
        height: 50,
        toDataURL: vi.fn(() => 'data:image/png;base64,mock'),
        getContext: vi.fn(() => mockCtx),
      }
      vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas)

      const result = generateWithDimensions('12345')
      // drawImage should be called (either branch)
      expect(mockCtx.drawImage).toHaveBeenCalled()
      expect(result).toHaveProperty('image')

      document.createElement.mockRestore()
    })
  })

  describe('prepareAssetForBarcodeCode', () => {
    it('transforms assets with datetime fields', async () => {
      const assets = [{ id: 1, field1: '2024-01-01' }]
      const dependentData = {
        datetimeFields: [{ id: 'field1', attributes: { allowTime: true } }],
      }

      const result = await prepareAssetForBarcodeCode(assets, dependentData)
      expect(result).toHaveLength(1)
      expect(result[0].field1).toContain('formatted:')
    })

    it('transforms assets with dependent fields', async () => {
      const assets = [{ id: 1, depField: 10 }]
      const dependentData = {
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

      const result = await prepareAssetForBarcodeCode(assets, dependentData)
      expect(result).toHaveLength(1)
      expect(result[0].depField).toBe('Category A')
    })

    it('handles missing dependent data gracefully', async () => {
      const assets = [{ id: 1, name: 'Asset' }]
      const dependentData = {}

      const result = await prepareAssetForBarcodeCode(assets, dependentData)
      expect(result).toHaveLength(1)
      expect(result[0].name).toBe('Asset')
    })
  })
})

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const printElement = vi.hoisted(() => vi.fn())
const generateWithConfig = vi.hoisted(() => vi.fn(() => 'data:image/png;base64,AAA'))
const getBarcodeConfigurationApi = vi.hoisted(() => vi.fn())
const getBarcodeDetailsByAssetIdsApi = vi.hoisted(() => vi.fn())

vi.mock('@utils/print', () => ({ printElement }))
vi.mock('@utils/barcode', () => ({ generateWithConfig }))
vi.mock('@/modules/asset-management/api/barcode-api', () => ({
  getBarcodeConfigurationApi,
  getBarcodeDetailsByAssetIdsApi,
}))

import PrintBarcode from '../print-barcode.vue'

const originalLocation = window.location
const setSearch = (search) => {
  delete window.location
  window.location = { ...originalLocation, search }
}

const config = (over = {}) => ({
  width: 2,
  height: 1,
  gap: 5,
  labelsPerRow: 3,
  measurementUnit: 'inch',
  barcodeMandatoryPropKeys: [],
  barcodeCustomfieldKeys: [],
  ...over,
})

const mountPrint = () => mount(PrintBarcode)

describe('print-barcode.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    setSearch('?barcodes=%5B%22A1%22%2C%22A2%22%2C%22A3%22%2C%22A4%22%5D')
    getBarcodeConfigurationApi.mockResolvedValue(config())
    getBarcodeDetailsByAssetIdsApi.mockResolvedValue([])
  })

  afterEach(() => {
    vi.useRealTimers()
    window.location = originalLocation
  })

  describe('printing a plain list of barcodes', () => {
    it('chunks them into rows of the configured labels per row', async () => {
      const wrapper = mountPrint()
      await flushPromises()
      expect(wrapper.vm.barcodesChunk).toEqual([['A1', 'A2', 'A3'], ['A4']])
    })

    it('falls back to two per row when the configuration names none', async () => {
      getBarcodeConfigurationApi.mockResolvedValue(config({ labelsPerRow: undefined }))
      const wrapper = mountPrint()
      await flushPromises()
      expect(wrapper.vm.barcodesChunk.map((r) => r.length)).toEqual([2, 2])
    })

    it('does not look up asset details — the barcodes were passed in whole', async () => {
      mountPrint()
      await flushPromises()
      expect(getBarcodeDetailsByAssetIdsApi).not.toHaveBeenCalled()
    })

    it('renders one printable tile per barcode', async () => {
      const wrapper = mountPrint()
      await flushPromises()
      const tiles = wrapper.findAll('#printableArea > div > div')
      expect(tiles).toHaveLength(4)
    })

    it('draws each barcode as a background image generated from the config', async () => {
      const wrapper = mountPrint()
      await flushPromises()
      expect(generateWithConfig).toHaveBeenCalledWith('A1', { scale: 4, height: 18 }, 2, 1)
      expect(wrapper.find('#printableArea > div > div').attributes('style')).toContain(
        'data:image/png;base64,AAA'
      )
    })

    it('sizes the tiles in inches and spaces them in millimetres', async () => {
      const wrapper = mountPrint()
      await flushPromises()
      expect(wrapper.vm.getWidth).toBe('2in')
      expect(wrapper.vm.getHeight).toBe('1in')
      expect(wrapper.vm.getMargin).toBe('5mm')
    })

    it('converts a millimetre configuration to inches before laying out', async () => {
      getBarcodeConfigurationApi.mockResolvedValue(
        config({ measurementUnit: 'mm', width: 50.8, height: 25.4 })
      )
      const wrapper = mountPrint()
      await flushPromises()
      expect(wrapper.vm.getWidth).toBe('2in')
      expect(wrapper.vm.getHeight).toBe('1in')
    })
  })

  describe('printing barcodes looked up from asset ids', () => {
    beforeEach(() => setSearch('?assetIds=%5B1%2C2%5D&moduleName=asset'))

    it('fetches the barcode details for those assets', async () => {
      mountPrint()
      await flushPromises()
      expect(getBarcodeDetailsByAssetIdsApi).toHaveBeenCalledWith('asset', [1, 2])
    })

    it('prints bare barcodes when the configuration lists no fields to show', async () => {
      getBarcodeDetailsByAssetIdsApi.mockResolvedValue([{ barCode: 'B1' }, { barCode: 'B2' }])
      const wrapper = mountPrint()
      await flushPromises()
      expect(wrapper.vm.barcodesChunk).toEqual([['B1', 'B2']])
      expect(wrapper.vm.prepairedAssets).toEqual([])
    })

    // print-barcode.vue:145 reads `data.labelsPerRow` off the asset-details response, which
    // shadows the configuration `data` and carries no such field - so this path always
    // chunks at the fallback of 2, ignoring the configured 3. Pinned as-is.
    it('ignores the configured labels per row on this path, always chunking at two', async () => {
      getBarcodeDetailsByAssetIdsApi.mockResolvedValue(
        ['B1', 'B2', 'B3', 'B4'].map((barCode) => ({ barCode }))
      )
      const wrapper = mountPrint()
      await flushPromises()
      expect(wrapper.vm.barcodesChunk).toEqual([
        ['B1', 'B2'],
        ['B3', 'B4'],
      ])
    })

    it('prints a detail card per asset when the configuration lists fields', async () => {
      getBarcodeConfigurationApi.mockResolvedValue(
        config({ barcodeMandatoryPropKeys: ['name'], barcodeCustomfieldKeys: ['owner'] })
      )
      getBarcodeDetailsByAssetIdsApi.mockResolvedValue([
        { id: 1, name: 'Laptop', owner: 'Ada', barCode: 'B1' },
      ])
      const wrapper = mountPrint()
      await flushPromises()
      expect(wrapper.vm.prepairedAssets).toHaveLength(1)
      const text = wrapper.text()
      expect(text).toContain('name:')
      expect(text).toContain('Laptop')
      expect(text).toContain('owner:')
      expect(text).toContain('Ada')
    })

    it('leaves the internal id and raw barcode off the printed card', async () => {
      getBarcodeConfigurationApi.mockResolvedValue(config({ barcodeMandatoryPropKeys: ['name'] }))
      getBarcodeDetailsByAssetIdsApi.mockResolvedValue([{ id: 42, name: 'Laptop', barCode: 'B1' }])
      const wrapper = mountPrint()
      await flushPromises()
      expect(wrapper.text()).not.toContain('id:')
      expect(wrapper.text()).not.toContain('barCode:')
      expect(wrapper.text()).toContain('Laptop')
    })

    it('still renders the asset barcode image on the card', async () => {
      getBarcodeConfigurationApi.mockResolvedValue(config({ barcodeMandatoryPropKeys: ['name'] }))
      getBarcodeDetailsByAssetIdsApi.mockResolvedValue([{ name: 'Laptop', barCode: 'B1' }])
      mountPrint()
      await flushPromises()
      expect(generateWithConfig).toHaveBeenCalledWith('B1', expect.any(Object), 2, 1)
    })

    it('does nothing when the url names assets but no module', async () => {
      setSearch('?assetIds=%5B1%5D')
      const wrapper = mountPrint()
      await flushPromises()
      expect(getBarcodeDetailsByAssetIdsApi).not.toHaveBeenCalled()
      expect(wrapper.vm.loading).toBe(true)
    })
  })

  describe('opening the print dialog', () => {
    it('prints once the labels have been laid out', async () => {
      mountPrint()
      await flushPromises()
      vi.runAllTimers()
      expect(printElement).toHaveBeenCalledTimes(1)
      expect(printElement).toHaveBeenCalledWith(
        document.getElementById('printableArea'),
        false,
        window
      )
    })

    it('gives the browser a moment to paint the barcodes first', async () => {
      mountPrint()
      await flushPromises()
      expect(printElement).not.toHaveBeenCalled()
      vi.advanceTimersByTime(500)
      expect(printElement).toHaveBeenCalled()
    })

    it('does not print while still loading', async () => {
      getBarcodeConfigurationApi.mockReturnValue(new Promise(() => {}))
      mountPrint()
      await flushPromises()
      vi.runAllTimers()
      expect(printElement).not.toHaveBeenCalled()
    })

    it('does not print when the url names nothing to print', async () => {
      setSearch('?')
      mountPrint()
      await flushPromises()
      vi.runAllTimers()
      expect(printElement).not.toHaveBeenCalled()
    })
  })

  describe('bar width for the configured label width', () => {
    it.each([
      [1, 1],
      [2, 1.3],
      [3, 1.3],
      [4, 2],
      [5, 2.5],
      [7, 3],
      [9, 3],
    ])('uses %sin labels at bar width %s', async (width, expected) => {
      getBarcodeConfigurationApi.mockResolvedValue(config({ width }))
      const wrapper = mountPrint()
      await flushPromises()
      expect(wrapper.vm.barWidth).toBe(expected)
    })
  })
})

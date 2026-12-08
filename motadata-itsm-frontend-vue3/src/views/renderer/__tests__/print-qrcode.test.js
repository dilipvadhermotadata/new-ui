import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const printElement = vi.hoisted(() => vi.fn())
const generateQrCodeApi = vi.hoisted(() => vi.fn())

vi.mock('@utils/print', () => ({ printElement }))
vi.mock('@src/modules/asset/asset-api', () => ({ generateQrCodeApi }))
vi.mock('@components/qr-code-label-print.vue', () => ({
  default: {
    name: 'QRCodeLabelPrint',
    props: ['qrAttributes', 'width', 'height'],
    emits: ['qrcode-image-loaded'],
    template: '<div class="qr-label" @click="$emit(\'qrcode-image-loaded\')" />',
  },
}))

import PrintQrcode from '../print-qrcode.vue'

const originalLocation = window.location
const setSearch = (search) => {
  delete window.location
  window.location = { ...originalLocation, search }
}

const template = { noOfLabelsPerRow: 2, labelWidth: 50, labelHeight: 30, gapBetweenLabels: 4 }
const attrs = (n) => Array.from({ length: n }, (_, i) => ({ id: i + 1 }))

describe('print-qrcode.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    setSearch('?assetIds=%5B1%2C2%5D&moduleName=asset&templateId=8')
    generateQrCodeApi.mockResolvedValue({ qrTemplate: template, qrAttributes: attrs(4) })
  })

  afterEach(() => {
    vi.useRealTimers()
    window.location = originalLocation
  })

  describe('loading the labels', () => {
    it('asks the api for the qr codes named in the print url', async () => {
      mount(PrintQrcode)
      await flushPromises()
      expect(generateQrCodeApi).toHaveBeenCalledWith('asset', [1, 2], '8')
    })

    it('chunks the labels into rows of the template width', async () => {
      const wrapper = mount(PrintQrcode)
      await flushPromises()
      expect(wrapper.vm.$.setupState.qrcodeChunk).toEqual([
        [{ id: 1 }, { id: 2 }],
        [{ id: 3 }, { id: 4 }],
      ])
    })

    it('falls back to two labels per row when the template names none', async () => {
      generateQrCodeApi.mockResolvedValue({
        qrTemplate: { ...template, noOfLabelsPerRow: undefined },
        qrAttributes: attrs(3),
      })
      const wrapper = mount(PrintQrcode)
      await flushPromises()
      expect(wrapper.vm.$.setupState.qrcodeChunk.map((r) => r.length)).toEqual([2, 1])
    })

    it('renders one label per qr code, sized from the template', async () => {
      const wrapper = mount(PrintQrcode)
      await flushPromises()
      const labels = wrapper.findAllComponents({ name: 'QRCodeLabelPrint' })
      expect(labels).toHaveLength(4)
      expect(labels[0].props('width')).toBe(50)
      expect(labels[0].props('height')).toBe(30)
      expect(labels[0].props('qrAttributes')).toEqual({ id: 1 })
    })

    it('marks the printable area so printElement can find it', async () => {
      const wrapper = mount(PrintQrcode)
      await flushPromises()
      expect(wrapper.find('#printableArea').exists()).toBe(true)
    })

    it('stops loading once the labels are in', async () => {
      const wrapper = mount(PrintQrcode)
      await flushPromises()
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })
  })

  describe('nothing to print', () => {
    it('stops loading immediately when the url names no assets', async () => {
      setSearch('?moduleName=asset')
      const wrapper = mount(PrintQrcode)
      await flushPromises()
      expect(generateQrCodeApi).not.toHaveBeenCalled()
      expect(wrapper.vm.$.setupState.loading).toBe(false)
      expect(wrapper.find('#printableArea').exists()).toBe(false)
    })

    it('stops loading rather than crashing on a malformed asset id list', async () => {
      setSearch('?assetIds=not-json&moduleName=asset')
      const wrapper = mount(PrintQrcode)
      await flushPromises()
      expect(generateQrCodeApi).not.toHaveBeenCalled()
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })

    it('keeps loading when the api resolves nothing', async () => {
      generateQrCodeApi.mockResolvedValue(null)
      const wrapper = mount(PrintQrcode)
      await flushPromises()
      expect(wrapper.vm.$.setupState.loading).toBe(true)
    })
  })

  describe('printing', () => {
    const loadAll = async (wrapper, count) => {
      const labels = wrapper.findAllComponents({ name: 'QRCodeLabelPrint' })
      for (let i = 0; i < count; i++) await labels[i].vm.$emit('qrcode-image-loaded')
      await flushPromises()
    }

    it('waits for every label image before opening the print dialog', async () => {
      const wrapper = mount(PrintQrcode)
      await flushPromises()
      await loadAll(wrapper, 3)
      vi.runAllTimers()
      expect(printElement).not.toHaveBeenCalled()
    })

    it('prints the printable area once the last image has loaded', async () => {
      const wrapper = mount(PrintQrcode)
      await flushPromises()
      await loadAll(wrapper, 4)
      vi.runAllTimers()
      expect(printElement).toHaveBeenCalledTimes(1)
      expect(printElement).toHaveBeenCalledWith(
        document.getElementById('printableArea'),
        false,
        window
      )
    })

    it('gives the browser a moment to paint before printing', async () => {
      const wrapper = mount(PrintQrcode)
      await flushPromises()
      await loadAll(wrapper, 4)
      expect(printElement).not.toHaveBeenCalled()
      vi.advanceTimersByTime(500)
      expect(printElement).toHaveBeenCalled()
    })

    it('opens the dialog only once, however many extra load events arrive', async () => {
      const wrapper = mount(PrintQrcode)
      await flushPromises()
      await loadAll(wrapper, 4)
      await loadAll(wrapper, 4)
      vi.runAllTimers()
      expect(printElement).toHaveBeenCalledTimes(1)
    })
  })
})

/**
 * Test type: Unit — usePdfExport composable.
 * Mocks jsPDF + html2canvas dynamic imports and exercises both export flows.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'

// Mock the lazy-loaded PDF libs
const pdfSave = vi.fn()
const pdfAddImage = vi.fn()
const pdfAddPage = vi.fn()
const pdfText = vi.fn()
const pdfSaveGS = vi.fn()
const pdfRestoreGS = vi.fn()
const pdfSetGState = vi.fn()
const pdfSetFontSize = vi.fn()
const pdfSetFont = vi.fn()
const pdfOutput = vi.fn(() => 'data:application/pdf;base64,QkFTRTY0')

class MockJsPDF {
  constructor() {
    this.internal = {
      pageSize: {
        getWidth: () => 210,
        getHeight: () => 297,
      },
    }
    this.GState = function GState(opts) {
      return opts
    }
    this.save = pdfSave
    this.addImage = pdfAddImage
    this.addPage = pdfAddPage
    this.text = pdfText
    this.saveGraphicsState = pdfSaveGS
    this.restoreGraphicsState = pdfRestoreGS
    this.setGState = pdfSetGState
    this.setFontSize = pdfSetFontSize
    this.setFont = pdfSetFont
    this.output = pdfOutput
  }
}

vi.mock('jspdf', () => ({ default: MockJsPDF }))

const html2canvasFn = vi.fn(async () => ({
  toDataURL: () => 'data:image/png;base64,FAKE',
}))
vi.mock('html2canvas', () => ({ default: html2canvasFn }))

// Stub utils so applyXxx/restoreXxx are deterministic
vi.mock('../../utils/pdf-export-utils.js', () => ({
  applyOklchFix: vi.fn(() => []),
  restoreOklchFix: vi.fn(),
  applyFontFix: vi.fn(() => []),
  restoreFontFix: vi.fn(),
  applyLayoutFix: vi.fn(() => []),
  restoreLayoutFix: vi.fn(),
}))

import { usePdfExport } from '../usePdfExport.js'

function buildPreviewEl({ pageCount = 2 } = {}) {
  const el = document.createElement('div')
  for (let i = 0; i < pageCount; i++) {
    const page = document.createElement('div')
    page.classList.add('pdf-page')
    Object.defineProperty(page, 'offsetWidth', { value: 794, configurable: true })
    Object.defineProperty(page, 'offsetHeight', { value: 1123, configurable: true })
    page.scrollIntoView = vi.fn()
    el.appendChild(page)
  }
  return el
}

function makeDeps({ previewEl = null, fields = [] } = {}) {
  return {
    pdfPreviewRef: ref(previewEl ? { $el: previewEl } : null),
    normalizedFieldsForPreview: ref(fields),
    contentOnlyForExport: ref(false),
    zoom: ref(75),
    downloading: ref(false),
    getFullPreviewHtml: vi.fn(() => '<p>Hi</p>'),
    getContentForPayload: vi.fn(() => '<p>Hi</p>'),
  }
}

describe('usePdfExport', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { ready: Promise.resolve() },
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('handleDownloadPdf returns early when pdfPreviewRef is null', async () => {
    const deps = makeDeps()
    const { handleDownloadPdf } = usePdfExport(deps)
    await handleDownloadPdf()
    expect(pdfSave).not.toHaveBeenCalled()
    expect(deps.downloading.value).toBe(false)
  })

  it('handleDownloadPdf returns early when no .pdf-page elements found', async () => {
    const previewEl = document.createElement('div')
    const deps = makeDeps({ previewEl })
    const { handleDownloadPdf } = usePdfExport(deps)
    await handleDownloadPdf()
    expect(pdfSave).not.toHaveBeenCalled()
  })

  it('handleDownloadPdf saves a multi-page PDF and restores zoom', async () => {
    const previewEl = buildPreviewEl({ pageCount: 2 })
    const deps = makeDeps({ previewEl })
    const { handleDownloadPdf } = usePdfExport(deps)

    await handleDownloadPdf()

    expect(html2canvasFn).toHaveBeenCalledTimes(2)
    expect(pdfAddImage).toHaveBeenCalledTimes(2)
    expect(pdfAddPage).toHaveBeenCalledTimes(1) // one fewer than page count
    expect(pdfSave).toHaveBeenCalledWith('digital-signature-template.pdf')
    expect(deps.zoom.value).toBe(75) // restored
    expect(deps.downloading.value).toBe(false)
    expect(deps.contentOnlyForExport.value).toBe(false)
  })

  it('handleDownloadPdf writes anchor strings for normalized fields on the matching page', async () => {
    const previewEl = buildPreviewEl({ pageCount: 1 })
    const deps = makeDeps({
      previewEl,
      fields: [
        {
          x: 100,
          y: 200,
          pageIndex: 0,
          signerRole: 'Manager Approver',
        },
      ],
    })
    const { handleDownloadPdf } = usePdfExport(deps)
    await handleDownloadPdf()

    expect(pdfText).toHaveBeenCalledWith(
      'manager_approver',
      expect.any(Number),
      expect.any(Number)
    )
    expect(pdfSaveGS).toHaveBeenCalled()
    expect(pdfRestoreGS).toHaveBeenCalled()
    expect(pdfSetGState).toHaveBeenCalled()
  })

  it('handleDownloadPdf falls back to "Signer" anchor for fields with no role/name', async () => {
    const previewEl = buildPreviewEl({ pageCount: 1 })
    const deps = makeDeps({
      previewEl,
      fields: [{ x: 1, y: 1, pageIndex: 0 }],
    })
    const { handleDownloadPdf } = usePdfExport(deps)
    await handleDownloadPdf()
    expect(pdfText).toHaveBeenCalledWith('signer', expect.any(Number), expect.any(Number))
  })

  it('handleDownloadPdf still cleans up downloading flag when html2canvas throws', async () => {
    html2canvasFn.mockRejectedValueOnce(new Error('canvas boom'))
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const previewEl = buildPreviewEl({ pageCount: 1 })
    const deps = makeDeps({ previewEl })
    const { handleDownloadPdf } = usePdfExport(deps)
    await handleDownloadPdf()
    expect(errSpy).toHaveBeenCalled()
    expect(deps.downloading.value).toBe(false)
    expect(deps.zoom.value).toBe(75)
    errSpy.mockRestore()
  })

  it('generatePdfBase64 returns base64 string from data URI', async () => {
    const previewEl = buildPreviewEl({ pageCount: 1 })
    const deps = makeDeps({ previewEl })
    const { generatePdfBase64 } = usePdfExport(deps)
    const out = await generatePdfBase64()
    expect(out).toBe('QkFTRTY0')
  })

  it('generatePdfBase64 returns null when pdfPreviewRef is null', async () => {
    const deps = makeDeps()
    const { generatePdfBase64 } = usePdfExport(deps)
    expect(await generatePdfBase64()).toBeNull()
  })

  it('generatePdfBase64 returns null when there are no .pdf-page elements', async () => {
    const previewEl = document.createElement('div')
    const deps = makeDeps({ previewEl })
    const { generatePdfBase64 } = usePdfExport(deps)
    expect(await generatePdfBase64()).toBeNull()
  })

  it('generatePdfBase64 logs and returns null on internal error', async () => {
    html2canvasFn.mockRejectedValueOnce(new Error('boom'))
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const previewEl = buildPreviewEl({ pageCount: 1 })
    const deps = makeDeps({ previewEl })
    const { generatePdfBase64 } = usePdfExport(deps)
    expect(await generatePdfBase64()).toBeNull()
    expect(errSpy).toHaveBeenCalled()
    errSpy.mockRestore()
  })
})

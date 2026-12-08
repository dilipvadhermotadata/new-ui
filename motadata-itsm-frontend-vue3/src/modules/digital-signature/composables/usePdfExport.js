/**
 * Composable for exporting document preview to PDF (html2canvas + jsPDF).
 * Handles style fixes for capture and transparent DocuSign anchor text.
 */
import { nextTick } from 'vue'
import {
  applyOklchFix,
  restoreOklchFix,
  applyFontFix,
  restoreFontFix,
  applyLayoutFix,
  restoreLayoutFix,
} from '../utils/pdf-export-utils.js'

const ZOOM_EXPORT = 100
const CAPTURE_SCALE = 2
const ANCHOR_FONT_SIZE = 12
const ANCHOR_BASELINE_OFFSET_MM = 3
const DEFAULT_PAGE_WIDTH_PX = 794
const DEFAULT_PAGE_HEIGHT_PX = 1123

/**
 * Get raw base64 string from jsPDF instance (no data URI prefix).
 * Strips any prefix like data:application/pdf;filename=generated.pdf;base64,
 * @param {import('jspdf').jsPDF} pdf
 * @returns {string|null}
 */
function getPdfBase64(pdf) {
  const dataUri = pdf.output('datauri')
  if (!dataUri || typeof dataUri !== 'string') return null
  const commaIndex = dataUri.indexOf(',')
  if (commaIndex === -1) return dataUri
  return dataUri.slice(commaIndex + 1)
}

/**
 * @param {Object} deps
 * @param {import('vue').Ref} deps.pdfPreviewRef
 * @param {import('vue').Ref} deps.normalizedFieldsForPreview
 * @param {import('vue').Ref} deps.contentOnlyForExport
 * @param {import('vue').Ref} deps.zoom
 * @param {import('vue').Ref} deps.downloading
 * @param {() => string} deps.getFullPreviewHtml
 * @param {() => string} deps.getContentForPayload
 */
export function usePdfExport(deps) {
  const {
    pdfPreviewRef,
    normalizedFieldsForPreview,
    contentOnlyForExport,
    zoom,
    downloading,
    getFullPreviewHtml,
    getContentForPayload,
  } = deps

  async function capturePageToCanvas(pageEl, html2canvas) {
    const appliedColors = applyOklchFix(pageEl)
    const appliedFonts = applyFontFix(pageEl)
    const appliedLayout = applyLayoutFix(pageEl)
    await new Promise((r) => requestAnimationFrame(r))

    try {
      return await html2canvas(pageEl, {
        scale: CAPTURE_SCALE,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      })
    } finally {
      restoreLayoutFix(appliedLayout)
      restoreFontFix(appliedFonts)
      restoreOklchFix(appliedColors)
    }
  }

  function addAnchorTextToPdf(pdf, pageIndex, pageEl, pageWidthPx, pageHeightPx) {
    const pageFields = (normalizedFieldsForPreview.value || []).filter(
      (f) => (f.pageIndex ?? 0) === pageIndex
    )
    const pdfW = pdf.internal.pageSize.getWidth()
    const pdfH = pdf.internal.pageSize.getHeight()
    pdf.setFontSize(ANCHOR_FONT_SIZE)
    pdf.setFont('helvetica', 'normal')

    for (const field of pageFields) {
      const anchorString = ((field.signerRole || field.signerName || 'Signer').trim() || 'Signer')
        .replace(/\s+/g, '_')
        .toLowerCase()
      const xMm = (field.x * pdfW) / pageWidthPx
      const yMm = (field.y * pdfH) / pageHeightPx + ANCHOR_BASELINE_OFFSET_MM
      pdf.saveGraphicsState()
      pdf.setGState(new pdf.GState({ opacity: 0 }))
      pdf.text(anchorString, xMm, yMm)
      pdf.restoreGraphicsState()
    }
  }

  async function handleDownloadPdf() {
    if (!pdfPreviewRef.value) return
    downloading.value = true
    const savedZoom = zoom.value
    try {
      const previewEl = pdfPreviewRef.value.$el?.value || pdfPreviewRef.value.$el
      if (!previewEl) return
      const pageElements = previewEl.querySelectorAll('.pdf-page')
      if (!pageElements?.length) return

      await document.fonts.ready
      contentOnlyForExport.value = true
      zoom.value = ZOOM_EXPORT
      await nextTick()
      await new Promise((r) => requestAnimationFrame(r))
      await new Promise((r) => setTimeout(r, 300))
      const [jsPDF, html2canvas] = await Promise.all([
        import('jspdf').then((m) => m.default || m),
        import('html2canvas').then((m) => m.default || m),
      ])

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      })

      for (let i = 0; i < pageElements.length; i++) {
        const pageEl = pageElements[i]
        pageEl.scrollIntoView({ behavior: 'instant', block: 'start' })
        await new Promise((r) => requestAnimationFrame(r))
        await new Promise((r) => setTimeout(r, 80))

        const canvas = await capturePageToCanvas(pageEl, html2canvas)
        const img = canvas.toDataURL('image/png', 1.0)
        const pdfW = pdf.internal.pageSize.getWidth()
        const pdfH = pdf.internal.pageSize.getHeight()
        if (i > 0) pdf.addPage()
        pdf.addImage(img, 'PNG', 0, 0, pdfW, pdfH, undefined, 'FAST')

        const pageWidthPx = pageEl.offsetWidth || DEFAULT_PAGE_WIDTH_PX
        const pageHeightPx = pageEl.offsetHeight || DEFAULT_PAGE_HEIGHT_PX
        addAnchorTextToPdf(pdf, i, pageEl, pageWidthPx, pageHeightPx)
      }

      pdf.save('digital-signature-template.pdf')
    } catch (e) {
      console.error('PDF download failed:', e)
    } finally {
      contentOnlyForExport.value = false
      zoom.value = savedZoom
      downloading.value = false
    }
  }

  /**
   * Renders the same PDF as handleDownloadPdf and returns its base64 string (no download).
   * @returns {Promise<string|null>} Base64-encoded PDF or null on failure.
   */
  async function generatePdfBase64() {
    if (!pdfPreviewRef.value) return null
    if (downloading) downloading.value = true
    const savedZoom = zoom.value
    try {
      const previewEl = pdfPreviewRef.value.$el?.value || pdfPreviewRef.value.$el
      if (!previewEl) return null
      const pageElements = previewEl.querySelectorAll('.pdf-page')
      if (!pageElements?.length) return null

      await document.fonts.ready
      contentOnlyForExport.value = true
      zoom.value = ZOOM_EXPORT
      await nextTick()
      await new Promise((r) => requestAnimationFrame(r))
      await new Promise((r) => setTimeout(r, 300))

      const [jsPDF, html2canvas] = await Promise.all([
        import('jspdf').then((m) => m.default || m),
        import('html2canvas').then((m) => m.default || m),
      ])

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      })

      for (let i = 0; i < pageElements.length; i++) {
        const pageEl = pageElements[i]
        pageEl.scrollIntoView({ behavior: 'instant', block: 'start' })
        await new Promise((r) => requestAnimationFrame(r))
        await new Promise((r) => setTimeout(r, 80))

        const canvas = await capturePageToCanvas(pageEl, html2canvas)
        const img = canvas.toDataURL('image/png', 1.0)
        const pdfW = pdf.internal.pageSize.getWidth()
        const pdfH = pdf.internal.pageSize.getHeight()
        if (i > 0) pdf.addPage()
        pdf.addImage(img, 'PNG', 0, 0, pdfW, pdfH, undefined, 'FAST')

        const pageWidthPx = pageEl.offsetWidth || DEFAULT_PAGE_WIDTH_PX
        const pageHeightPx = pageEl.offsetHeight || DEFAULT_PAGE_HEIGHT_PX
        addAnchorTextToPdf(pdf, i, pageEl, pageWidthPx, pageHeightPx)
      }

      return getPdfBase64(pdf)
    } catch (e) {
      console.error('PDF base64 generation failed:', e)
      return null
    } finally {
      contentOnlyForExport.value = false
      zoom.value = savedZoom
      if (downloading) downloading.value = false
    }
  }

  return { handleDownloadPdf, generatePdfBase64 }
}

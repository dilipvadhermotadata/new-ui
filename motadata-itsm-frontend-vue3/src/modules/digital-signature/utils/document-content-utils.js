/**
 * Pure utilities for document content: stripping signature/preview markup,
 * merging editor output with signature blocks, and building signature inline HTML.
 */

const EDITOR_STRIP_SELECTOR =
  '[data-type="signature-field"], .signature-field-inline, .positioned-signature-field, .pdf-page-number'
const PREVIEW_STRIP_SELECTOR = '.positioned-signature-field, .pdf-page-number'
const SIGNATURE_BLOCK_SELECTOR = '[data-type="signature-field"], .signature-field-inline'

/**
 * Remove all signature UI and preview chrome so editor shows only body text.
 */
export function stripSignatureTagsFromHtml(html) {
  if (!html || typeof document === 'undefined') return html || ''
  const div = document.createElement('div')
  div.innerHTML = html
  div.querySelectorAll(EDITOR_STRIP_SELECTOR).forEach((el) => el.remove())
  return div.innerHTML
}

/**
 * Remove only preview chrome (overlay divs, page numbers); keep inline signature spans.
 */
export function stripPreviewArtifactsFromHtml(html) {
  if (!html || typeof document === 'undefined') return html || ''
  const div = document.createElement('div')
  div.innerHTML = html
  div.querySelectorAll(PREVIEW_STRIP_SELECTOR).forEach((el) => el.remove())
  return div.innerHTML
}

/**
 * Extract signature blocks (outer HTML) from full content for re-append after editor edit.
 */
export function extractSignatureBlocksFromHtml(html) {
  if (!html || typeof document === 'undefined') return []
  const div = document.createElement('div')
  div.innerHTML = html
  const nodes = div.querySelectorAll(SIGNATURE_BLOCK_SELECTOR)
  return Array.from(nodes).map((el) => el.outerHTML)
}

/**
 * Merge editor output (no signature tags) with previous signature blocks.
 */
export function mergeSignatureTagsBack(editorHtml, previousFullHtml) {
  const blocks = extractSignatureBlocksFromHtml(previousFullHtml || '')
  if (!blocks.length) return editorHtml || ''
  const trimmed = (editorHtml || '').trim()
  return trimmed ? `${trimmed} ${blocks.join(' ')}` : blocks.join(' ')
}

const SIGNER_COLOR = 'var(--neutral-light)'

/**
 * Build inline HTML span for a signature field (display in editor/preview).
 * Uses neutral design token for all signers.
 */
export function buildSignatureInlineHtml(payload) {
  const name = (payload.signerName || payload.signerRole || 'Signer')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
  return `<span data-type="signature-field" data-signer-id="${
    payload.signerId || ''
  }" class="signature-field-inline" style="display:inline-flex;align-items:center;padding:4px 8px;margin:0 4px;background:var(--neutral-lightest);border:1px dashed ${SIGNER_COLOR};border-radius:4px;font-size:10px;font-weight:700;color:${SIGNER_COLOR};font-family:Arial,Helvetica,sans-serif;">${name}</span>`
}

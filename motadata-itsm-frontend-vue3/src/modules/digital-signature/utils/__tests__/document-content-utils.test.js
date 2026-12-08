/**
 * Test type: Unit — pure HTML utilities (jsdom).
 */
import { describe, it, expect } from 'vitest'
import {
  stripSignatureTagsFromHtml,
  stripPreviewArtifactsFromHtml,
  extractSignatureBlocksFromHtml,
  mergeSignatureTagsBack,
  buildSignatureInlineHtml,
} from '../document-content-utils.js'

describe('document-content-utils', () => {
  describe('stripSignatureTagsFromHtml', () => {
    it('returns empty string for null/undefined/empty', () => {
      expect(stripSignatureTagsFromHtml(null)).toBe('')
      expect(stripSignatureTagsFromHtml(undefined)).toBe('')
      expect(stripSignatureTagsFromHtml('')).toBe('')
    })

    it('removes signature-field-inline spans', () => {
      const html =
        '<p>Hello</p><span class="signature-field-inline">SIG</span><p>World</p>'
      const out = stripSignatureTagsFromHtml(html)
      expect(out).toContain('<p>Hello</p>')
      expect(out).toContain('<p>World</p>')
      expect(out).not.toContain('signature-field-inline')
      expect(out).not.toContain('SIG')
    })

    it('removes positioned-signature-field overlays', () => {
      const html = '<p>Body</p><div class="positioned-signature-field">F</div>'
      expect(stripSignatureTagsFromHtml(html)).toBe('<p>Body</p>')
    })

    it('removes pdf-page-number elements', () => {
      const html = '<p>X</p><div class="pdf-page-number">Page 1</div>'
      expect(stripSignatureTagsFromHtml(html)).toBe('<p>X</p>')
    })

    it('removes [data-type="signature-field"] elements', () => {
      const html = '<p>Y</p><span data-type="signature-field">A</span>'
      expect(stripSignatureTagsFromHtml(html)).toBe('<p>Y</p>')
    })
  })

  describe('stripPreviewArtifactsFromHtml', () => {
    it('returns empty string for falsy', () => {
      expect(stripPreviewArtifactsFromHtml('')).toBe('')
      expect(stripPreviewArtifactsFromHtml(null)).toBe('')
    })

    it('removes positioned-signature-field but KEEPS inline signature spans', () => {
      const html =
        '<span class="signature-field-inline">SIG</span><div class="positioned-signature-field">PF</div>'
      const out = stripPreviewArtifactsFromHtml(html)
      expect(out).toContain('signature-field-inline')
      expect(out).not.toContain('positioned-signature-field')
    })

    it('removes pdf-page-number but keeps body content', () => {
      const html = '<p>Hi</p><div class="pdf-page-number">1</div>'
      const out = stripPreviewArtifactsFromHtml(html)
      expect(out).toContain('<p>Hi</p>')
      expect(out).not.toContain('pdf-page-number')
    })
  })

  describe('extractSignatureBlocksFromHtml', () => {
    it('returns [] for empty input', () => {
      expect(extractSignatureBlocksFromHtml('')).toEqual([])
      expect(extractSignatureBlocksFromHtml(null)).toEqual([])
    })

    it('extracts outerHTML of signature blocks', () => {
      const html =
        '<p>Body</p><span data-type="signature-field" data-signer-id="1">A</span>' +
        '<span class="signature-field-inline">B</span>'
      const blocks = extractSignatureBlocksFromHtml(html)
      expect(blocks).toHaveLength(2)
      expect(blocks[0]).toContain('data-type="signature-field"')
      expect(blocks[1]).toContain('signature-field-inline')
    })

    it('returns empty array when no blocks present', () => {
      expect(extractSignatureBlocksFromHtml('<p>Plain</p>')).toEqual([])
    })
  })

  describe('mergeSignatureTagsBack', () => {
    it('returns editorHtml unchanged when no previous blocks', () => {
      expect(mergeSignatureTagsBack('<p>X</p>', '<p>nothing</p>')).toBe('<p>X</p>')
    })

    it('appends signature blocks after editor body', () => {
      const editor = '<p>Body</p>'
      const previous = '<p>Body</p><span data-type="signature-field">SIG</span>'
      const out = mergeSignatureTagsBack(editor, previous)
      expect(out.startsWith('<p>Body</p>')).toBe(true)
      expect(out).toContain('data-type="signature-field"')
    })

    it('returns just blocks when editor body is empty', () => {
      const previous = '<span class="signature-field-inline">SIG</span>'
      const out = mergeSignatureTagsBack('', previous)
      expect(out).toContain('signature-field-inline')
      expect(out.startsWith('<span')).toBe(true)
    })

    it('handles null editorHtml safely', () => {
      const previous = '<span class="signature-field-inline">x</span>'
      const out = mergeSignatureTagsBack(null, previous)
      expect(out).toContain('signature-field-inline')
    })
  })

  describe('buildSignatureInlineHtml', () => {
    it('uses signerName when present', () => {
      const html = buildSignatureInlineHtml({
        signerId: 'a',
        signerName: 'Alice',
      })
      expect(html).toContain('data-signer-id="a"')
      expect(html).toContain('Alice')
      expect(html).toContain('signature-field-inline')
    })

    it('falls back to signerRole, then "Signer"', () => {
      expect(buildSignatureInlineHtml({ signerRole: 'CEO' })).toContain('CEO')
      expect(buildSignatureInlineHtml({})).toContain('>Signer<')
    })

    it('escapes < and > in name to prevent injection', () => {
      const html = buildSignatureInlineHtml({ signerName: '<script>x</script>' })
      expect(html).not.toContain('<script>')
      expect(html).toContain('&lt;script&gt;')
    })

    it('renders empty data-signer-id when signerId missing', () => {
      const html = buildSignatureInlineHtml({ signerName: 'X' })
      expect(html).toContain('data-signer-id=""')
    })
  })
})

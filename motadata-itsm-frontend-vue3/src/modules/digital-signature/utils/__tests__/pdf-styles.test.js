/**
 * Test type: Unit — PDF style constants and CSS string.
 */
import { describe, it, expect } from 'vitest'
import {
  A4_WIDTH_PT,
  A4_HEIGHT_PT,
  A4_MARGIN_PT,
  CONTENT_WIDTH_PT,
  CONTENT_HEIGHT_PT,
  PDF_STYLE_CSS,
} from '../pdf-styles.js'

describe('pdf-styles constants', () => {
  it('A4 dimensions are 72-DPI points', () => {
    expect(A4_WIDTH_PT).toBe(595.28)
    expect(A4_HEIGHT_PT).toBe(841.89)
  })

  it('A4 margin is 57pt', () => {
    expect(A4_MARGIN_PT).toBe(57)
  })

  it('CONTENT_WIDTH_PT = A4_WIDTH_PT − 2 × A4_MARGIN_PT', () => {
    expect(CONTENT_WIDTH_PT).toBeCloseTo(A4_WIDTH_PT - A4_MARGIN_PT * 2, 5)
  })

  it('CONTENT_HEIGHT_PT = A4_HEIGHT_PT − 2 × A4_MARGIN_PT', () => {
    expect(CONTENT_HEIGHT_PT).toBeCloseTo(A4_HEIGHT_PT - A4_MARGIN_PT * 2, 5)
  })
})

describe('PDF_STYLE_CSS', () => {
  it('is a non-empty string', () => {
    expect(typeof PDF_STYLE_CSS).toBe('string')
    expect(PDF_STYLE_CSS.length).toBeGreaterThan(100)
  })

  it('scopes every selector to .pdf-styled-content', () => {
    expect(PDF_STYLE_CSS).toContain('.pdf-styled-content')
  })

  it('does not include <style> tags (raw CSS only)', () => {
    expect(PDF_STYLE_CSS).not.toContain('<style')
    expect(PDF_STYLE_CSS).not.toContain('</style>')
  })

  it('includes typography rules for h1..h6 and lists', () => {
    expect(PDF_STYLE_CSS).toContain('h1')
    expect(PDF_STYLE_CSS).toContain('h6')
    expect(PDF_STYLE_CSS).toContain('ul')
    expect(PDF_STYLE_CSS).toContain('ol')
  })

  it('uses Arial as the base font family', () => {
    expect(PDF_STYLE_CSS).toContain('Arial')
  })
})

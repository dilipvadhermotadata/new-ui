/**
 * Test type: Unit — DOM style fix utilities (jsdom).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  applyOklchFix,
  restoreOklchFix,
  applyFontFix,
  restoreFontFix,
  applyLayoutFix,
  restoreLayoutFix,
} from '../pdf-export-utils.js'

function makeTree() {
  const parent = document.createElement('div')
  const child = document.createElement('span')
  parent.appendChild(child)
  document.body.appendChild(parent)
  return { parent, child }
}

describe('pdf-export-utils', () => {
  let tree
  beforeEach(() => {
    tree = makeTree()
  })
  afterEach(() => {
    tree.parent.remove()
    vi.restoreAllMocks()
  })

  describe('applyOklchFix / restoreOklchFix', () => {
    it('replaces oklch() colors with fallback values', () => {
      vi.spyOn(window, 'getComputedStyle').mockImplementation(() => ({
        getPropertyValue: (p) =>
          p === 'color' ? 'oklch(0.5 0.2 30)' : '',
        color: 'oklch(0.5 0.2 30)',
      }))
      const applied = applyOklchFix(tree.parent)
      expect(applied.length).toBeGreaterThan(0)
      expect(tree.parent.style.color).toBe('rgb(51, 65, 85)') // #334155 normalized
    })

    it('keeps rgb / hex colors as-is (still recorded for restore)', () => {
      vi.spyOn(window, 'getComputedStyle').mockImplementation(() => ({
        getPropertyValue: (p) => (p === 'color' ? 'rgb(10, 20, 30)' : ''),
        color: 'rgb(10, 20, 30)',
      }))
      const applied = applyOklchFix(tree.parent)
      expect(applied.length).toBeGreaterThan(0)
      expect(tree.parent.style.color).toBe('rgb(10, 20, 30)')
    })

    it('replaces var(--x) with fallback values', () => {
      vi.spyOn(window, 'getComputedStyle').mockImplementation(() => ({
        getPropertyValue: (p) =>
          p === 'background-color' ? 'var(--bg)' : '',
        backgroundColor: 'var(--bg)',
      }))
      const applied = applyOklchFix(tree.parent)
      expect(applied.length).toBeGreaterThan(0)
      // backgroundColor fallback is 'transparent'
      expect(['transparent', 'rgba(0, 0, 0, 0)']).toContain(
        tree.parent.style.backgroundColor
      )
    })

    it('skips empty / nullish values', () => {
      vi.spyOn(window, 'getComputedStyle').mockReturnValue({
        getPropertyValue: () => '',
      })
      const applied = applyOklchFix(tree.parent)
      expect(applied).toEqual([])
    })

    it('restoreOklchFix returns each modified node to its previous value', () => {
      tree.parent.style.color = 'rgb(0, 0, 0)'
      vi.spyOn(window, 'getComputedStyle').mockImplementation(() => ({
        getPropertyValue: (p) => (p === 'color' ? 'rgb(0, 0, 0)' : ''),
        color: 'rgb(0, 0, 0)',
      }))
      const applied = applyOklchFix(tree.parent)
      tree.parent.style.color = 'red'
      restoreOklchFix(applied)
      expect(tree.parent.style.color).toBe('rgb(0, 0, 0)')
    })
  })

  describe('applyFontFix / restoreFontFix', () => {
    it('inlines font-family from computed style', () => {
      vi.spyOn(window, 'getComputedStyle').mockImplementation(() => ({
        getPropertyValue: (p) => (p === 'font-family' ? 'Arial' : ''),
        fontFamily: 'Arial',
      }))
      const applied = applyFontFix(tree.parent)
      expect(applied.length).toBeGreaterThan(0)
      expect(tree.parent.style.fontFamily).toBe('Arial')
    })

    it('restoreFontFix reverts inline values', () => {
      tree.parent.style.fontFamily = 'Times'
      vi.spyOn(window, 'getComputedStyle').mockImplementation(() => ({
        getPropertyValue: (p) => (p === 'font-family' ? 'Times' : ''),
        fontFamily: 'Times',
      }))
      const applied = applyFontFix(tree.parent)
      tree.parent.style.fontFamily = 'Helvetica'
      restoreFontFix(applied)
      expect(tree.parent.style.fontFamily).toBe('Times')
    })
  })

  describe('applyLayoutFix / restoreLayoutFix', () => {
    it('inlines padding from computed style', () => {
      vi.spyOn(window, 'getComputedStyle').mockImplementation(() => ({
        getPropertyValue: (p) => (p === 'padding' ? '10px' : ''),
        padding: '10px',
      }))
      const applied = applyLayoutFix(tree.parent)
      expect(applied.length).toBeGreaterThan(0)
      expect(tree.parent.style.padding).toBe('10px')
    })

    it('restoreLayoutFix reverts inline values', () => {
      tree.parent.style.padding = '5px'
      vi.spyOn(window, 'getComputedStyle').mockImplementation(() => ({
        getPropertyValue: (p) => (p === 'padding' ? '5px' : ''),
        padding: '5px',
      }))
      const applied = applyLayoutFix(tree.parent)
      tree.parent.style.padding = '20px'
      restoreLayoutFix(applied)
      expect(tree.parent.style.padding).toBe('5px')
    })

    it('restoreXxx no-ops when style was never set on a node', () => {
      // node.style undefined branch — synthesize a node-like object
      const fakeApplied = [{ node: {}, prop: 'color', prev: 'red' }]
      expect(() => restoreLayoutFix(fakeApplied)).not.toThrow()
      expect(() => restoreFontFix(fakeApplied)).not.toThrow()
      expect(() => restoreOklchFix(fakeApplied)).not.toThrow()
    })
  })

  it('apply* tolerates element with no querySelectorAll (style-less nodes)', () => {
    const stripped = { style: null }
    expect(() => applyOklchFix(stripped)).not.toThrow()
    expect(() => applyFontFix(stripped)).not.toThrow()
    expect(() => applyLayoutFix(stripped)).not.toThrow()
  })
})

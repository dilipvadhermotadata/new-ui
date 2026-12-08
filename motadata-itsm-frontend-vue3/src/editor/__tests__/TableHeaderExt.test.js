import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@tiptap/extension-table-header', () => ({
  TableHeader: {
    extend: vi.fn((config) => ({ ...config, _extended: true })),
  },
}))

vi.mock('@tiptap/core', () => ({
  mergeAttributes: vi.fn((...args) => Object.assign({}, ...args)),
}))

import { TableHeaderExt } from '../TableHeaderExt.js'

describe('TableHeaderExt', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('is defined and exported', () => {
    expect(TableHeaderExt).toBeDefined()
  })

  it('has _extended marker from TableHeader.extend', () => {
    expect(TableHeaderExt._extended).toBe(true)
  })

  it('has name set to tableHeader', () => {
    expect(TableHeaderExt.name).toBe('tableHeader')
  })

  it('parseHTML returns tag th', () => {
    const result = TableHeaderExt.parseHTML()
    expect(result).toEqual([{ tag: 'th' }])
  })

  describe('addAttributes', () => {
    let attrs

    beforeEach(() => {
      attrs = TableHeaderExt.addAttributes.call({ parent: undefined })
    })

    it('includes backgroundColor attribute with default null', () => {
      expect(attrs.backgroundColor).toBeDefined()
      expect(attrs.backgroundColor.default).toBeNull()
    })

    it('includes color attribute with default null', () => {
      expect(attrs.color).toBeDefined()
      expect(attrs.color.default).toBeNull()
    })

    it('includes width attribute with default null', () => {
      expect(attrs.width).toBeDefined()
      expect(attrs.width.default).toBeNull()
    })

    it('includes border attribute with default null', () => {
      expect(attrs.border).toBeDefined()
      expect(attrs.border.default).toBeNull()
    })

    it('parseHTML for backgroundColor reads from element style', () => {
      const el = { style: { backgroundColor: 'green' } }
      expect(attrs.backgroundColor.parseHTML(el)).toBe('green')
    })

    it('parseHTML for backgroundColor returns null when empty', () => {
      const el = { style: { backgroundColor: '' } }
      expect(attrs.backgroundColor.parseHTML(el)).toBeNull()
    })

    it('renderHTML for backgroundColor returns style when set', () => {
      const result = attrs.backgroundColor.renderHTML({ backgroundColor: 'green' })
      expect(result).toEqual({ style: 'background-color: green' })
    })

    it('renderHTML for backgroundColor returns {} when null', () => {
      const result = attrs.backgroundColor.renderHTML({ backgroundColor: null })
      expect(result).toEqual({})
    })

    it('renderHTML for color returns style when set', () => {
      const result = attrs.color.renderHTML({ color: 'red' })
      expect(result).toEqual({ style: 'color: red' })
    })

    it('renderHTML for color returns {} when null', () => {
      const result = attrs.color.renderHTML({ color: null })
      expect(result).toEqual({})
    })

    it('renderHTML for width returns style when set', () => {
      const result = attrs.width.renderHTML({ width: '150px' })
      expect(result).toEqual({ style: 'width: 150px' })
    })

    it('renderHTML for width returns {} when null', () => {
      const result = attrs.width.renderHTML({ width: null })
      expect(result).toEqual({})
    })

    it('renderHTML for border returns style when set', () => {
      const result = attrs.border.renderHTML({ border: '2px dashed gray' })
      expect(result).toEqual({ style: 'border: 2px dashed gray' })
    })

    it('renderHTML for border returns {} when null', () => {
      const result = attrs.border.renderHTML({ border: null })
      expect(result).toEqual({})
    })

    it('calls parent() when parent is available', () => {
      const parent = vi.fn(() => ({ colspan: { default: 1 } }))
      const result = TableHeaderExt.addAttributes.call({ parent })
      expect(parent).toHaveBeenCalled()
      expect(result.colspan).toBeDefined()
    })
  })

  describe('renderHTML', () => {
    const mockThis = { options: { HTMLAttributes: {} } }

    it('returns th element array', () => {
      const result = TableHeaderExt.renderHTML.call(mockThis, { HTMLAttributes: {} })
      expect(result[0]).toBe('th')
    })

    it('builds style from HTMLAttributes with backgroundColor', () => {
      const result = TableHeaderExt.renderHTML.call(mockThis, {
        HTMLAttributes: { backgroundColor: '#eee' },
      })
      expect(result[0]).toBe('th')
      expect(result[1].style).toContain('background-color: #eee')
    })

    it('builds style from HTMLAttributes with color', () => {
      const result = TableHeaderExt.renderHTML.call(mockThis, {
        HTMLAttributes: { color: 'green' },
      })
      expect(result[1].style).toContain('color: green')
    })

    it('builds style from HTMLAttributes with width', () => {
      const result = TableHeaderExt.renderHTML.call(mockThis, {
        HTMLAttributes: { width: '300px' },
      })
      expect(result[1].style).toContain('width: 300px')
    })

    it('builds style from HTMLAttributes with border', () => {
      const result = TableHeaderExt.renderHTML.call(mockThis, {
        HTMLAttributes: { border: '2px solid blue' },
      })
      expect(result[1].style).toContain('border: 2px solid blue')
    })

    it('builds combined style from multiple attributes', () => {
      const result = TableHeaderExt.renderHTML.call(mockThis, {
        HTMLAttributes: { backgroundColor: '#eee', color: 'green', width: '300px', border: '2px solid blue' },
      })
      expect(result[1].style).toContain('background-color: #eee')
      expect(result[1].style).toContain('color: green')
      expect(result[1].style).toContain('width: 300px')
      expect(result[1].style).toContain('border: 2px solid blue')
    })

    it('has 0 as last element (content hole)', () => {
      const result = TableHeaderExt.renderHTML.call(mockThis, { HTMLAttributes: {} })
      expect(result[result.length - 1]).toBe(0)
    })

    it('does not include style when no style attributes set', () => {
      const result = TableHeaderExt.renderHTML.call(mockThis, { HTMLAttributes: {} })
      expect(result[1].style).toBeUndefined()
    })
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@tiptap/extension-table-cell', () => ({
  TableCell: {
    extend: vi.fn((config) => ({ ...config, _extended: true })),
  },
}))

vi.mock('@tiptap/core', () => ({
  mergeAttributes: vi.fn((...args) => Object.assign({}, ...args)),
}))

import { TableCellExt } from '../TableCellExt.js'

describe('TableCellExt', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('is defined and exported', () => {
    expect(TableCellExt).toBeDefined()
  })

  it('has _extended marker from TableCell.extend', () => {
    expect(TableCellExt._extended).toBe(true)
  })

  it('has name set to tableCell', () => {
    expect(TableCellExt.name).toBe('tableCell')
  })

  it('parseHTML returns tag td', () => {
    const result = TableCellExt.parseHTML()
    expect(result).toEqual([{ tag: 'td' }])
  })

  describe('addAttributes', () => {
    let attrs

    beforeEach(() => {
      // Call addAttributes without a parent
      attrs = TableCellExt.addAttributes.call({ parent: undefined })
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
      const el = { style: { backgroundColor: 'red' } }
      expect(attrs.backgroundColor.parseHTML(el)).toBe('red')
    })

    it('parseHTML for backgroundColor returns null when empty', () => {
      const el = { style: { backgroundColor: '' } }
      expect(attrs.backgroundColor.parseHTML(el)).toBeNull()
    })

    it('renderHTML for backgroundColor returns style when set', () => {
      const result = attrs.backgroundColor.renderHTML({ backgroundColor: 'red' })
      expect(result).toEqual({ style: 'background-color: red' })
    })

    it('renderHTML for backgroundColor returns {} when null', () => {
      const result = attrs.backgroundColor.renderHTML({ backgroundColor: null })
      expect(result).toEqual({})
    })

    it('renderHTML for color returns style when set', () => {
      const result = attrs.color.renderHTML({ color: 'blue' })
      expect(result).toEqual({ style: 'color: blue' })
    })

    it('renderHTML for color returns {} when null', () => {
      const result = attrs.color.renderHTML({ color: null })
      expect(result).toEqual({})
    })

    it('renderHTML for width returns style when set', () => {
      const result = attrs.width.renderHTML({ width: '200px' })
      expect(result).toEqual({ style: 'width: 200px' })
    })

    it('renderHTML for width returns {} when null', () => {
      const result = attrs.width.renderHTML({ width: null })
      expect(result).toEqual({})
    })

    it('renderHTML for border returns style when set', () => {
      const result = attrs.border.renderHTML({ border: '1px solid black' })
      expect(result).toEqual({ style: 'border: 1px solid black' })
    })

    it('renderHTML for border returns {} when null', () => {
      const result = attrs.border.renderHTML({ border: null })
      expect(result).toEqual({})
    })

    it('calls parent() when parent is available', () => {
      const parent = vi.fn(() => ({ colspan: { default: 1 } }))
      const result = TableCellExt.addAttributes.call({ parent })
      expect(parent).toHaveBeenCalled()
      expect(result.colspan).toBeDefined()
    })
  })

  describe('renderHTML', () => {
    const mockThis = { options: { HTMLAttributes: {} } }

    it('returns td element array', () => {
      const result = TableCellExt.renderHTML.call(mockThis, { HTMLAttributes: {} })
      expect(result[0]).toBe('td')
    })

    it('builds style from HTMLAttributes with backgroundColor', () => {
      const result = TableCellExt.renderHTML.call(mockThis, {
        HTMLAttributes: { backgroundColor: '#fff' },
      })
      expect(result[0]).toBe('td')
      // The style is passed to mergeAttributes; merged result includes style
      const attrs = result[1]
      expect(attrs.style).toContain('background-color: #fff')
    })

    it('builds style from HTMLAttributes with color', () => {
      const result = TableCellExt.renderHTML.call(mockThis, {
        HTMLAttributes: { color: 'blue' },
      })
      expect(result[1].style).toContain('color: blue')
    })

    it('builds style from HTMLAttributes with width', () => {
      const result = TableCellExt.renderHTML.call(mockThis, {
        HTMLAttributes: { width: '100px' },
      })
      expect(result[1].style).toContain('width: 100px')
    })

    it('builds style from HTMLAttributes with border', () => {
      const result = TableCellExt.renderHTML.call(mockThis, {
        HTMLAttributes: { border: '1px solid red' },
      })
      expect(result[1].style).toContain('border: 1px solid red')
    })

    it('builds combined style from multiple attributes', () => {
      const result = TableCellExt.renderHTML.call(mockThis, {
        HTMLAttributes: { backgroundColor: '#fff', color: 'blue', width: '200px', border: '1px solid black' },
      })
      expect(result[1].style).toContain('background-color: #fff')
      expect(result[1].style).toContain('color: blue')
      expect(result[1].style).toContain('width: 200px')
      expect(result[1].style).toContain('border: 1px solid black')
    })

    it('has 0 as last element (content hole)', () => {
      const result = TableCellExt.renderHTML.call(mockThis, { HTMLAttributes: {} })
      expect(result[result.length - 1]).toBe(0)
    })

    it('does not include style when no style attributes set', () => {
      const result = TableCellExt.renderHTML.call(mockThis, { HTMLAttributes: {} })
      expect(result[1].style).toBeUndefined()
    })
  })
})

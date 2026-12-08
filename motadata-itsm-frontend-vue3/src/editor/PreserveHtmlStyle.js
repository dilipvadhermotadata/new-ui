import { Extension } from '@tiptap/core'
import { NEUTRAL_BORDER_COLOR, neutralizeBorderColor } from './neutralBorder'

// ProseMirror drops inline styles it has no attr for, which erases email signature table
// borders/padding (e.g. `border-right` dividers) now that the editor no longer gridlines cells.
const TABLE_TYPES = ['table', 'tableRow', 'tableCell', 'tableHeader']
const CELL_TYPES = new Set(['tableCell', 'tableHeader'])

// The browser's own CSS parser: invalid and Office-only (`mso-*`) declarations drop out on assignment.
const toStyle = (css) => {
  const style = document.createElement('div').style
  style.cssText = css || ''
  return style
}

// Pasted HTML is untrusted: nothing may overlay the app UI or reference script.
const isUnsafe = (prop, value) =>
  prop === 'z-index' ||
  (prop === 'position' && /^(fixed|absolute|sticky)/i.test(value)) ||
  /javascript:|vbscript:/i.test(value)

export const stripUnsafeStyles = (style) => {
  for (const prop of Array.from(style)) {
    if (isUnsafe(prop, style.getPropertyValue(prop))) style.removeProperty(prop)
  }
  return style
}

const sanitize = (css) => {
  const style = stripUnsafeStyles(toStyle(css))
  // Pasted `border: 1px solid` (no color) renders near-black in the text color; editor tables
  // use neutral grey. Must happen here: an inline border beats any stylesheet override.
  neutralizeBorderColor(style)
  return style.cssText || null
}

// `<table border="1">` draws its grid without any CSS, so it would paste borderless now that
// the editor no longer gridlines cells. Prepended, so a cell's own border style still wins.
const legacyBorder = (cell) => {
  const width = parseInt(cell.closest('table')?.getAttribute('border'), 10)
  return width > 0 ? `border: ${width}px solid ${NEUTRAL_BORDER_COLOR};` : ''
}

// Tables saved before TFS-48911 got their grid from aieditor's cell CSS, which the editor now
// resets. Markup holding only what tiptap itself writes is such a table; pasted HTML rarely is.
// ponytail: a pasted table with no attrs and no styles at all also gets the grid back.
const PLAIN_TABLE_ATTRS = new Set(['style'])
const PLAIN_TABLE_STYLES = new Set(['min-width', 'width'])
const PLAIN_CELL_ATTRS = new Set(['colspan', 'rowspan', 'colwidth', 'style'])
const PLAIN_CELL_STYLES = new Set(['background-color', 'color', 'width'])

const onlyHas = (el, attrs, styles) =>
  Array.from(el.attributes).every((attr) => attrs.has(attr.name)) &&
  Array.from(el.style).every((prop) => styles.has(prop))

const isLegacyGridTable = (table) =>
  !!table.querySelector('[data-editor-grid]') ||
  (onlyHas(table, PLAIN_TABLE_ATTRS, PLAIN_TABLE_STYLES) &&
    Array.from(table.querySelectorAll('td, th')).every((cell) =>
      onlyHas(cell, PLAIN_CELL_ATTRS, PLAIN_CELL_STYLES)
    ))

// Every cell asks about the same table; cache so a large table isn't rescanned per cell.
const gridVerdicts = new WeakMap()
const inLegacyGridTable = (cell) => {
  const table = cell.closest('table')
  if (!table) return false
  if (!gridVerdicts.has(table)) gridVerdicts.set(table, isLegacyGridTable(table))
  return gridVerdicts.get(table)
}

// On cells, not the table: aieditor's table view builds its own <table> and drops node attrs.
const legacyGridAttribute = {
  types: [...CELL_TYPES],
  attributes: {
    editorGrid: {
      default: false,
      parseHTML: inLegacyGridTable,
      renderHTML: (attrs) => (attrs.editorGrid ? { 'data-editor-grid': '' } : {}),
    },
  },
}

export const PreserveHtmlStyle = Extension.create({
  name: 'preserveHtmlStyle',

  addGlobalAttributes() {
    const styleAttributes = TABLE_TYPES.map((type) => ({
      types: [type],
      attributes: {
        style: {
          default: null,
          parseHTML: (el) =>
            sanitize(
              (CELL_TYPES.has(type) ? legacyBorder(el) : '') + (el.getAttribute('style') || '')
            ),
          renderHTML: (attrs) => {
            if (!attrs.style) return {}
            const style = toStyle(attrs.style)
            // Cell attrs the table menu edits re-render these; a stale copy here would fight the edit.
            if (CELL_TYPES.has(type)) {
              if (attrs.backgroundColor) style.removeProperty('background')
              if (attrs.color) style.removeProperty('color')
              if (attrs.width) style.removeProperty('width')
              if (attrs.border) style.removeProperty('border')
            }
            return style.cssText ? { style: style.cssText } : {}
          },
        },
      },
    }))
    return [...styleAttributes, legacyGridAttribute]
  },
})

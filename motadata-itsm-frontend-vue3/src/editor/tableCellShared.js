import { mergeAttributes } from '@tiptap/core'
import { neutralizeBorderColor } from './neutralBorder'

// Each attribute maps 1:1 to an inline style property.
const styleAttribute = (cssProperty, key) => ({
  default: null,
  parseHTML: (element) => element.style[key] || null,
  renderHTML: (attributes) =>
    attributes[key] ? { style: `${cssProperty}: ${attributes[key]}` } : {},
})

const repeat = (el, width) => Array(parseInt(el.getAttribute('span'), 10) || 1).fill(width)

// One entry per column. LibreOffice writes `<colgroup span="2" width="85">` with no <col>s.
const columnWidths = (table) =>
  Array.from(table.querySelectorAll(':scope > colgroup')).flatMap((group) => {
    const cols = group.querySelectorAll(':scope > col')
    const groupWidth = group.getAttribute('width')
    if (!cols.length) return repeat(group, groupWidth)
    return Array.from(cols).flatMap((col) => repeat(col, col.getAttribute('width') || groupWidth))
  })

// tiptap's colgroup fallback skips the first column (index 0 is falsy), so a pasted
// Sheets/Excel table loses that one width and stretches to the full editor width.
// TODO: drop this override once tiptap fixes the `cellIndex &&` check (verified on 3.22.3).
const colwidth = {
  default: null,
  parseHTML: (element) => {
    const own = element.getAttribute('colwidth')
    if (own) return own.split(',').map((width) => parseInt(width, 10))
    const table = element.closest('table')
    const width = table && parseInt(columnWidths(table)[element.cellIndex], 10)
    return width ? [width] : null
  },
}

export const cellAttributes = {
  colwidth,
  backgroundColor: styleAttribute('background-color', 'backgroundColor'),
  color: styleAttribute('color', 'color'),
  width: styleAttribute('width', 'width'),
  border: {
    ...styleAttribute('border', 'border'),
    // This attr re-renders the cell's uniform border and outranks PreserveHtmlStyle's copy,
    // so a pasted border with no color needs the same neutral grey here, or it shows black.
    parseHTML: (element) => {
      if (!element.style.border) return null
      const style = document.createElement('div').style
      style.border = element.style.border
      return neutralizeBorderColor(style).border || null
    },
  },
}

export function renderCell(tag, options, HTMLAttributes) {
  const { backgroundColor, color, width, border, ...rest } = HTMLAttributes
  const style = [
    backgroundColor && `background-color: ${backgroundColor}`,
    color && `color: ${color}`,
    width && `width: ${width}`,
    border && `border: ${border}`,
  ]
    .filter(Boolean)
    .join('; ')

  return [tag, mergeAttributes(options.HTMLAttributes, rest, style ? { style } : {}), 0]
}

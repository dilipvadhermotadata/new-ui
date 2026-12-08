import { Node } from '@tiptap/core'
import DOMPurify from 'dompurify'
import { NEUTRAL_BORDER_COLOR } from '../neutralBorder'
import { stripUnsafeStyles } from '../PreserveHtmlStyle'

// Why not ProseMirror (TFS-48911): it re-renders HTML from schema nodes, keeping only declared
// attrs, so div/span styles, cellpadding/role/valign and inter-tag spaces are dropped and cell
// text gets wrapped in <p>. No schema extension makes arbitrary email HTML round-trip exactly.

// Received mail lands here, so it is attacker-controlled: no forms that could phish credentials.
// Buttons stay (templates use them); without a form or script they can't submit anything.
const PURIFY_CONFIG = {
  USE_PROFILES: { html: true },
  ADD_ATTR: ['style'],
  FORBID_TAGS: ['form', 'input', 'select', 'textarea'],
}

// Collapse text whitespace the way the browser renders it, or the editor's
// preserveHtmlSpaces() turns template indentation into visible &nbsp; runs.
// Not \s: it matches &nbsp; (U+00A0), which templates use on purpose.
const collapseWhitespace = (root) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.parentElement?.closest('pre, textarea')) {
      node.nodeValue = node.nodeValue.replace(/[ \t\n\r\f]+/g, ' ')
    }
  }
}

export const cleanRawHtml = (html) => {
  const template = document.createElement('template')
  template.innerHTML = DOMPurify.sanitize(html || '', PURIFY_CONFIG)
  // A shadow root doesn't contain position:fixed, so inline overlays must go.
  template.content.querySelectorAll('[style]').forEach((el) => stripUnsafeStyles(el.style))
  collapseWhitespace(template.content)
  return template.innerHTML.trim()
}

export const wrapRawHtml = (html) => `<div data-raw-html="">${html}</div>`

export const hasRawHtml = (html) => /<div data-raw-html/.test(html || '')

// Shows the block's own HTML in the import modal instead of the wrapper.
export const unwrapRawHtml = (html) => {
  const template = document.createElement('template')
  template.innerHTML = html || ''
  template.content
    .querySelectorAll('div[data-raw-html]')
    .forEach((wrapper) => wrapper.replaceWith(...wrapper.childNodes))
  return template.innerHTML
}

// Shadow DOM so editor/app CSS (p margins, table cell borders) can't restyle the template.
// The reset sits on an inner wrapper, not :host: the host keeps its own page styles (the
// preview box's border and size) while nothing the page sets on it inherits into the template.
// White like the mail client it is sent to. Returns the natively editable content element.
// Mentions repeat the pill from rich-text.less, which can't reach into the shadow root.
// `contain:layout` keeps fixed/absolute/z-index from <style> rules inside the block (no clipping).
// `.inherit-font` must follow `.reset`: same specificity, so only source order beats all:initial.
const ISOLATED_CSS =
  '.reset{all:initial;display:block;contain:layout;background:#fff;color:#000}' +
  '.inherit-font{font:inherit;line-height:inherit}' +
  '[contenteditable]{outline:none}' +
  "span[data-type='mention']{display:inline-block;padding:.2rem .5rem;font-weight:500;" +
  'line-height:1.4;white-space:nowrap;background:var(--neutral-lighter);border-radius:.25rem}'

// inheritFont: take the app font/size instead of the browser default. Off for the editor block
// and import preview, which should look like the recipient's mail client.
export const renderIsolatedHtml = (host, html, { inheritFont = false } = {}) => {
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' })
  const resetClass = inheritFont ? 'reset inherit-font' : 'reset'
  root.innerHTML = `<style>${ISOLATED_CSS}</style><div class="${resetClass}"><div>${html}</div></div>`
  return root.lastElementChild.firstElementChild
}

// The block's last caret, so toolbar actions (which take focus) can still edit inside it.
const activeIn = (editor) => {
  const active = editor?.storage?.rawHtmlBlock?.active
  return active?.content.isConnected ? active : null
}

// Safari has no shadowRoot.getSelection() and its document selection stops at the shadow host,
// so ask getComposedRanges for this root. Object form first: Chrome silently ignores the bare
// ShadowRoot argument (returns a range at <body>), while Safari 17 throws on the object.
const composedRange = (selection, shadowRoot) => {
  try {
    return selection.getComposedRanges({ shadowRoots: [shadowRoot] })[0]
  } catch {
    return selection.getComposedRanges(shadowRoot)[0]
  }
}

export const shadowCaretRange = (shadowRoot) => {
  const own = shadowRoot.getSelection?.()
  if (own) return own.rangeCount ? own.getRangeAt(0).cloneRange() : null
  const selection = document.getSelection()
  if (!selection?.rangeCount) return null
  const found = selection.getComposedRanges ? composedRange(selection, shadowRoot) : null
  if (!found) return selection.getRangeAt(0).cloneRange()
  const range = document.createRange()
  range.setStart(found.startContainer, found.startOffset)
  range.setEnd(found.endContainer, found.endOffset)
  return range
}

// setBaseAndExtent, not addRange: it is the call Safari accepts for nodes inside a shadow root.
const restoreCaret = ({ content, range }) => {
  content.focus()
  const { startContainer, startOffset, endContainer, endOffset } = range
  document.getSelection().setBaseAndExtent(startContainer, startOffset, endContainer, endOffset)
}

/** Runs a native editing command inside the active imported block; false if none is active. */
export const rawHtmlCommand = (editor, command, value) => {
  const active = activeIn(editor)
  if (!active) return false
  restoreCaret(active)
  document.execCommand('styleWithCSS', false, true)
  document.execCommand(command, false, value)
  return true
}

/** Toolbar active state for the block's caret, read from the browser; null if no block is active. */
export const rawHtmlIsActive = (editor, command, value) => {
  if (!activeIn(editor)) return null
  return command === 'formatBlock'
    ? document.queryCommandValue('formatBlock').toLowerCase() === value
    : document.queryCommandState(command)
}

/** execCommand only knows sizes 1-7: apply 7, then swap the keyword it writes for the px size. */
export const rawHtmlFontSize = (editor, size) => {
  if (!rawHtmlCommand(editor, 'fontSize', '7')) return false
  const { content } = activeIn(editor)
  content.querySelectorAll('[style*="xxx-large"]').forEach((el) => (el.style.fontSize = size))
  content.dispatchEvent(new Event('input', { bubbles: true }))
  return true
}

export const rawHtmlCell = (editor) => {
  const active = activeIn(editor)
  const node = active?.range.startContainer
  const cell = (node?.nodeType === 1 ? node : node?.parentElement)?.closest('td, th')
  return cell && active.content.contains(cell) ? cell : null
}

const RESIZE_EDGE_PX = 4

// The cell whose right border is under the pointer (left border = previous cell's right).
const resizableCellAt = (event) => {
  const cell = event.target.closest?.('td, th')
  if (!cell) return null
  const { left, right } = cell.getBoundingClientRect()
  if (right - event.clientX <= RESIZE_EDGE_PX) return cell
  if (event.clientX - left <= RESIZE_EDGE_PX) return cell.previousElementSibling
  return null
}

/**
 * Drag a column border to resize it, like the editor's own tables (ProseMirror's column
 * resizing can't reach this markup). Calls `onDone` once the drag ends.
 */
export const enableColumnResize = (content, onDone) => {
  content.addEventListener('mousemove', (event) => {
    if (event.buttons) return
    content.style.cursor = resizableCellAt(event) ? 'col-resize' : ''
  })
  content.addEventListener('mousedown', (event) => {
    const cell = content.contentEditable === 'true' && resizableCellAt(event)
    if (!cell) return
    event.preventDefault()
    const startX = event.clientX
    const startWidth = cell.getBoundingClientRect().width
    const index = cell.cellIndex
    // ponytail: matches cells by index, so a colspan row can resize the wrong cell
    const rows = Array.from(cell.closest('table').rows)
    const onMove = (move) => {
      const width = `${Math.max(20, Math.round(startWidth + move.clientX - startX))}px`
      rows.forEach((row) => row.cells[index]?.style.setProperty('width', width))
    }
    const onUp = () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
      onDone()
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  })
}

const emptyCopy = (cell) => {
  const copy = cell.cloneNode(false)
  copy.innerHTML = '<br>'
  return copy
}

// ponytail: colspan/rowspan aren't re-flowed and merge is a no-op; edit the HTML for those.
const TABLE_ACTIONS = {
  add_row_before: (cell) => cell.parentElement.before(rowCopy(cell.parentElement)),
  add_row_after: (cell) => cell.parentElement.after(rowCopy(cell.parentElement)),
  delete_row: (cell) => {
    const table = cell.closest('table')
    cell.parentElement.remove()
    if (!table.rows.length) table.remove()
  },
  add_column_before: (cell) => eachColumnCell(cell, (c) => c.before(emptyCopy(c))),
  add_column_after: (cell) => eachColumnCell(cell, (c) => c.after(emptyCopy(c))),
  delete_column: (cell) => eachColumnCell(cell, (c) => c.remove()),
  delete: (cell) => cell.closest('table').remove(),
  add_border: (cell) => (cell.style.border = `1px solid ${NEUTRAL_BORDER_COLOR}`),
  remove_border: (cell) => (cell.style.border = '0px'),
  cell_background: (cell, color) => (cell.style.backgroundColor = color),
}

function rowCopy(row) {
  const copy = row.cloneNode(false)
  copy.append(...Array.from(row.cells, emptyCopy))
  return copy
}

function eachColumnCell(cell, fn) {
  // Read once: deleting the caret's own cell mid-loop turns its cellIndex into -1.
  const index = cell.cellIndex
  for (const row of Array.from(cell.closest('table').rows)) {
    const target = row.cells[Math.min(index, row.cells.length - 1)]
    if (target) fn(target)
  }
}

/** Table-menu action on the cell holding the block's caret; false if no imported block is active. */
export const rawHtmlTableCommand = (editor, key, value) => {
  const active = activeIn(editor)
  if (!active) return false
  const cell = rawHtmlCell(editor)
  if (cell && TABLE_ACTIONS[key]) {
    TABLE_ACTIONS[key](cell, value)
    active.content.dispatchEvent(new Event('input', { bubbles: true }))
  }
  return true
}

// One atom node holding the HTML string: ProseMirror has no positions inside it, so its commands
// can't edit it. It renders in a shadow root with native contenteditable, the toolbar/table menu
// use the rawHtml* helpers above, and every edit is written back to the `html` attribute.
export const RawHtmlBlock = Node.create({
  name: 'rawHtmlBlock',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: false,
  priority: 1000,

  addOptions() {
    return { onCaretChange: null }
  },

  addStorage() {
    return { active: null }
  },

  // A click back into normal editor text ends block editing for the toolbar.
  onFocus() {
    this.editor.storage.rawHtmlBlock.active = null
  },

  addAttributes() {
    return {
      html: {
        default: '',
        rendered: false,
        parseHTML: (el) => cleanRawHtml(el.innerHTML),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-raw-html]', priority: 100 }]
  },

  // A DOM node, not a spec array: the markup must be serialized verbatim. `html` was
  // sanitized on parse, so assigning it here can't run script.
  renderHTML({ node }) {
    const dom = document.createElement('div')
    dom.setAttribute('data-raw-html', '')
    dom.innerHTML = node.attrs.html
    return dom
  },

  // Native contenteditable inside the block: the browser changes only what the user edits,
  // and ProseMirror never rebuilds the markup. Each edit is written back to `html`.
  addNodeView() {
    const { options } = this
    return ({ node, editor, getPos }) => {
      const dom = document.createElement('div')
      dom.className = 'raw-html-block'
      dom.contentEditable = 'false'
      let current = node.attrs.html
      let content
      const render = () => {
        content = renderIsolatedHtml(dom, current)
        content.contentEditable = String(editor.isEditable)
        enableColumnResize(content, () =>
          content.dispatchEvent(new Event('input', { bubbles: true }))
        )
      }
      render()
      dom.shadowRoot.addEventListener('input', () => {
        current = cleanRawHtml(content.innerHTML)
        editor.view.dispatch(editor.state.tr.setNodeMarkup(getPos(), undefined, { html: current }))
      })
      const trackCaret = () => {
        const range = shadowCaretRange(dom.shadowRoot)
        if (!range || !content.contains(range.startContainer)) return
        editor.storage.rawHtmlBlock.active = { content, range }
        options.onCaretChange?.()
      }
      document.addEventListener('selectionchange', trackCaret)
      return {
        dom,
        destroy: () => document.removeEventListener('selectionchange', trackCaret),
        ignoreMutation: () => true,
        // Keys, clicks and paste inside the block belong to the browser, not ProseMirror.
        stopEvent: () => editor.isEditable,
        update(updated) {
          if (updated.type.name !== 'rawHtmlBlock') return false
          if (updated.attrs.html !== current) {
            current = updated.attrs.html
            render()
          }
          return true
        },
      }
    }
  },
})

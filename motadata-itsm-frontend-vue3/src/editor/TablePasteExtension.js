import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from 'prosemirror-state'
import { NEUTRAL_BORDER_COLOR } from './neutralBorder'

const TABLE_EDITING_KEY_PREFIX = 'selectingCells$'

const SIDES = ['top', 'right', 'bottom', 'left']
// Excel's ProgId; LibreOffice Calc (and Sheets) tag cells with data-sheets-value, old Calc sdval/sdnum.
const SPREADSHEET_MARKERS = /ProgId[^>]*Excel\.Sheet|office:excel|data-sheets-value|\ssd(val|num)=/i
const HAS_STYLESHEET = /<style[\s>]/i
const HAS_TABLE = /<table[\s>]/i
// Borders/fills, plus what the bold/italic/underline marks parse from a cell (Excel's
// `.xl40 {font-weight:700}`). No font size: LibreOffice's `td, p {font-size:x-small}` shrinks all text.
const KEPT_DECLARATION = /^\s*(border|background|font-weight|font-style|text-decoration)/i

const needsTransform = (html) =>
  HAS_TABLE.test(html) && (HAS_STYLESHEET.test(html) || SPREADSHEET_MARKERS.test(html))

// Office ships cell borders/fills as <head> class rules (`.xl65 {border:.5pt solid windowtext}`)
// and aieditor keeps only <body>, so they vanish; Sheets inlines them. Fold rules into `style`.
// ponytail: flat-rule regex, enough for Office's stylesheet; no specificity, source order only.
const inlineStylesheetRules = (doc) => {
  const css = Array.from(doc.querySelectorAll('style'), (el) => el.textContent)
    .join('\n')
    .replace(/<!--|-->|\/\*[\s\S]*?\*\//g, '')
    .replace(/@[^{;]*\{[^{}]*\}/g, '')
  const fromRules = new Map()
  for (const [, selector, declarations] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const kept = declarations.split(';').filter((d) => KEPT_DECLARATION.test(d))
    if (!kept.length) continue
    let matches
    try {
      matches = doc.body.querySelectorAll(selector.trim())
    } catch {
      continue
    }
    matches.forEach((el) => fromRules.set(el, `${fromRules.get(el) || ''}${kept.join(';')};`))
  }
  // Inline style goes last so it still wins, as it did in Excel.
  fromRules.forEach((rules, el) =>
    el.setAttribute('style', rules + (el.getAttribute('style') || ''))
  )
  doc.querySelectorAll('style').forEach((el) => el.remove())
}

const drawsBorder = (cell) =>
  SIDES.some(
    (side) => !/^(|none|hidden)$/.test(cell.style.getPropertyValue(`border-${side}-style`))
  )

// Spreadsheet gridlines are view-only: Excel and Calc copy a sheet with no drawn borders as bare
// text, while Sheets sends `border="1"`. Give such tables the editor's neutral grid.
const addGridIfBorderless = (doc) => {
  const cells = Array.from(doc.body.querySelectorAll('td, th'))
  if (cells.some(drawsBorder)) return
  cells.forEach((cell) => cell.style.setProperty('border', `1px solid ${NEUTRAL_BORDER_COLOR}`))
}

export const transformPastedTableHtml = (html) => {
  if (!needsTransform(html)) return html
  const doc = new DOMParser().parseFromString(html, 'text/html')
  inlineStylesheetRules(doc)
  if (SPREADSHEET_MARKERS.test(html)) addGridIfBorderless(doc)
  return doc.body.innerHTML
}

/**
 * Restores Vue 2 table-paste behaviour: a copied row pasted with the cursor in a
 * cell grows the table instead of being dumped inside that cell.
 *
 * aieditor's `pasteExt` (priority 1000) matches any table-only clipboard HTML and
 * routes it through insertContent(), which nests the table in the cell and returns
 * true — so prosemirror-tables' handlePaste never runs. Outranking it and calling
 * that handler first restores the native behaviour; non-table pastes fall through
 * to pasteExt untouched, except Office/spreadsheet tables (see transformPastedTableHtml).
 */
export const TablePasteExtension = Extension.create({
  name: 'tablePaste',
  priority: 1100,

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey(this.name),
        props: {
          transformPastedHTML: transformPastedTableHtml,
          handlePaste(view, event, slice) {
            // Reuse aieditor's *bundled* prosemirror-tables — a top-level import
            // would be a second module instance with its own CellSelection class,
            // so `sel instanceof CellSelection` would miss on cell-range pastes.
            const tableEditing = view.state.plugins.find((plugin) =>
              plugin.key?.startsWith(TABLE_EDITING_KEY_PREFIX)
            )
            if (tableEditing?.props?.handlePaste?.(view, event, slice)) return true
            // pasteExt re-reads the raw clipboard and would drop the inlined styles, so insert
            // the already-transformed slice ourselves.
            if (!needsTransform(event.clipboardData?.getData('text/html') || '')) return false
            view.dispatch(view.state.tr.replaceSelection(slice).scrollIntoView())
            return true
          },
        },
      }),
    ]
  },
})

import { describe, it, expect, vi } from 'vitest'

vi.mock('@tiptap/core', () => ({
  Extension: {
    create: vi.fn((config) => ({ ...config, _created: true })),
  },
}))

vi.mock('prosemirror-state', () => ({
  Plugin: vi.fn(function (config) {
    return config
  }),
  PluginKey: vi.fn(function (name) {
    this.name = name
    return this
  }),
}))

import { TablePasteExtension, transformPastedTableHtml } from '../TablePasteExtension.js'

const getHandlePaste = () => {
  const plugins = TablePasteExtension.addProseMirrorPlugins.call({ name: 'tablePaste' })
  return plugins[0].props.handlePaste
}

const viewWith = (plugins) => ({ state: { plugins } })

describe('TablePasteExtension', () => {
  it('outranks aieditor pasteExt (priority 1000)', () => {
    expect(TablePasteExtension.priority).toBeGreaterThan(1000)
  })

  it('delegates to the bundled tableEditing plugin and reports it handled the paste', () => {
    const tableHandlePaste = vi.fn(() => true)
    const view = viewWith([
      { key: 'aie-paste$', props: { handlePaste: vi.fn() } },
      { key: 'selectingCells$', props: { handlePaste: tableHandlePaste } },
    ])
    const event = {}
    const slice = {}

    expect(getHandlePaste()(view, event, slice)).toBe(true)
    expect(tableHandlePaste).toHaveBeenCalledWith(view, event, slice)
  })

  it('falls through when the paste is not table content', () => {
    const view = viewWith([{ key: 'selectingCells$', props: { handlePaste: () => false } }])
    expect(getHandlePaste()(view, {}, {})).toBe(false)
  })

  it('falls through when tableEditing is absent', () => {
    expect(getHandlePaste()(viewWith([{ key: 'aie-paste$', props: {} }]), {}, {})).toBe(false)
  })

  it('inserts an Excel table slice itself so pasteExt cannot drop its inlined styles', () => {
    const tr = { replaceSelection: vi.fn(() => tr), scrollIntoView: vi.fn(() => tr) }
    const view = { state: { plugins: [], tr }, dispatch: vi.fn() }
    const html = '<style>.xl65{border:1px solid red}</style><table><tr><td>a</td></tr></table>'
    const event = { clipboardData: { getData: () => html } }
    const slice = {}

    expect(getHandlePaste()(view, event, slice)).toBe(true)
    expect(tr.replaceSelection).toHaveBeenCalledWith(slice)
    expect(view.dispatch).toHaveBeenCalledWith(tr)
  })
})

describe('transformPastedTableHtml', () => {
  const EXCEL_HTML = `<html><head><style><!--
    @page {margin:.75in .7in;}
    td {padding-top:1px; font-size:11pt; background:#ffc000;}
    .xl65 {mso-style-parent:style0; border:.5pt solid windowtext;}
    --></style></head><body><!--StartFragment--><table border=0>
    <tr><td class=xl65>a</td><td class=xl65 style='border-left:2pt dotted red'>b</td><td>c</td></tr>
    </table><!--EndFragment--></body></html>`

  const cells = () => {
    const div = document.createElement('div')
    div.innerHTML = transformPastedTableHtml(EXCEL_HTML)
    return div.querySelectorAll('td')
  }

  it('moves class-based borders onto the cells', () => {
    expect(cells()[0].style.borderTop).toBe('0.5pt solid windowtext')
  })

  it('lets the cell inline style override the class rule', () => {
    const [, b] = cells()
    expect(b.style.borderLeftStyle).toBe('dotted')
    expect(b.style.borderRightStyle).toBe('solid')
  })

  it('applies element rules to cells without a class', () => {
    expect(cells()[2].style.backgroundColor).toBe('rgb(255, 192, 0)')
  })

  it('keeps class-based bold, which the bold mark parses from the cell', () => {
    const div = document.createElement('div')
    div.innerHTML = transformPastedTableHtml(
      '<style>.xl40 {color:black; font-weight:700; font-family:Calibri;}</style><table><tr><td class=xl40>x</td></tr></table>'
    )
    const td = div.querySelector('td')
    expect(td.style.fontWeight).toBe('700')
    expect(td.style.fontFamily).toBe('')
  })

  it('does not inline font size or padding', () => {
    expect(cells()[2].style.fontSize).toBe('')
    expect(cells()[2].style.paddingTop).toBe('')
  })

  it('leaves HTML without a stylesheet untouched', () => {
    const html = '<table><tr><td style="border:1px solid">a</td></tr></table>'
    expect(transformPastedTableHtml(html)).toBe(html)
  })

  describe('Excel sheet with gridlines only', () => {
    const sheet = (cellStyle = '') => `<html><head>
      <meta name=ProgId content=Excel.Sheet>
      <style>td {padding-top:1px;}</style></head><body><table>
      <tr><td style='${cellStyle}'>a</td><td>b</td></tr></table></body></html>`
    const pasted = (html) => {
      const div = document.createElement('div')
      div.innerHTML = transformPastedTableHtml(html)
      return div.querySelectorAll('td')
    }

    it('gets the neutral grid', () => {
      pasted(sheet()).forEach((td) => expect(td.style.borderTopStyle).toBe('solid'))
    })

    it('keeps its own borders when any cell draws one', () => {
      const [, b] = pasted(sheet('border-bottom:.5pt solid windowtext'))
      expect(b.style.borderTopStyle).toBe('')
    })

    it('is left alone when it is not from Excel', () => {
      const [a] = pasted(sheet().replace('<meta name=ProgId content=Excel.Sheet>', ''))
      expect(a.style.borderTopStyle).toBe('')
    })
  })

  it('gives a borderless LibreOffice Calc table the grid without its x-small font', () => {
    const calc = `<html><head><meta name="generator" content="LibreOffice 26.2.6.3 (Linux)"/>
      <style type="text/css">body,div,table,thead,tbody,tfoot,tr,th,td,p { font-size:x-small }</style>
      </head><body><table cellspacing="0" border="0"><tr>
      <td align="left" data-sheets-value="{ &quot;1&quot;: 2, &quot;2&quot;: &quot;a&quot;}">a</td>
      </tr></table></body></html>`
    const div = document.createElement('div')
    div.innerHTML = transformPastedTableHtml(calc)
    const td = div.querySelector('td')
    expect(td.style.borderTopStyle).toBe('solid')
    expect(td.style.fontSize).toBe('')
  })
})

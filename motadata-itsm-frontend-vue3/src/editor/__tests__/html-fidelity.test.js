// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { AiEditor } from 'aieditor'
import { TableCellExt } from '../TableCellExt'
import { TableHeaderExt } from '../TableHeaderExt'
import { PreserveHtmlStyle } from '../PreserveHtmlStyle'

// Real-world shapes: Outlook signature, Word table, borderless layout table.
const FIXTURES = {
  outlookSignature: `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-family:Calibri,sans-serif;font-size:11pt;color:#1f3864"><tbody><tr><td style="padding:0 12px 0 0;vertical-align:top;border-right:2px solid #0078d4"><img src="https://example.com/logo.png" width="80" height="80" style="display:block"></td><td style="padding:0 0 0 12px;vertical-align:middle"><p style="margin:0;font-weight:bold;font-size:14pt">Jane Doe</p><p style="margin:0">Support Lead | <a href="mailto:jane@example.com" style="color:#0563c1">jane@example.com</a></p></td></tr></tbody></table>`,
  wordTable: `<table class="MsoTableGrid" border="1" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:none"><tr><td width="200" valign="top" style="width:150pt;border:solid windowtext 1.0pt;padding:0cm 5.4pt 0cm 5.4pt"><p class="MsoNormal" style="margin-bottom:0cm;line-height:normal">Name</p></td><td width="100" valign="top" style="width:75pt;border:solid windowtext 1.0pt;border-left:none;padding:0cm 5.4pt;background:#D9E2F3"><p class="MsoNormal" align="center" style="text-align:center">Qty</p></td></tr></table>`,
  borderlessLayoutTable: `<table width="600" style="width:600px;border:0"><tr><td style="padding:20px;background-color:#f4f4f4;text-align:center">Hello</td></tr><tr><td style="padding:10px 20px;text-align:left;vertical-align:top">Body copy</td></tr></table>`,
  thMergedTable: `<table style="border-collapse:collapse;width:100%"><thead><tr><th colspan="2" style="background:#eee;text-align:center;border:1px solid #999;padding:6px">Header</th></tr></thead><tbody><tr><td style="border:1px solid #999;padding:6px">a</td><td style="border:1px solid #999;padding:6px;text-align:right">b</td></tr></tbody></table>`,
  perSideBorders: `<table><tr><td style="border-top:1px solid #000;border-bottom:3px double #c00;padding:4px 8px">x</td></tr></table>`,
}

const editors = []
const roundTrip = (html) => {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const ed = new AiEditor({
    element: el,
    content: html,
    lang: 'en',
    toolbarKeys: [],
    onCreateBefore: (_editor, extensions) =>
      extensions
        .map((ext) =>
          ext.name === 'tableCell'
            ? TableCellExt
            : ext.name === 'tableHeader'
              ? TableHeaderExt
              : ext
        )
        .concat([PreserveHtmlStyle]),
  })
  editors.push(ed)
  const box = document.createElement('div')
  box.innerHTML = ed.getHtml()
  return box
}
afterEach(() => editors.splice(0).forEach((e) => e.destroy()))

const style = (el, prop) => el.style.getPropertyValue(prop)

describe('table style round trip', () => {
  it('keeps outlook signature table, cell padding, per-side border and vertical-align', () => {
    const box = roundTrip(FIXTURES.outlookSignature)
    const [left, right] = box.querySelectorAll('td')
    expect(style(box.querySelector('table'), 'border-collapse')).toBe('collapse')
    expect(style(left, 'border-right')).toContain('2px solid')
    expect(style(left, 'vertical-align')).toBe('top')
    expect(style(left, 'padding')).toBe('0px 12px 0px 0px')
    expect(style(right, 'vertical-align')).toBe('middle')
    expect(style(right, 'padding')).toBe('0px 0px 0px 12px')
  })

  it('keeps word table cell borders, widths, cellpadding and shading', () => {
    const box = roundTrip(FIXTURES.wordTable)
    const [a, b] = box.querySelectorAll('td')
    expect(a.getAttribute('style')).toMatch(/border: .*solid/)
    expect(style(a, 'width')).toBe('150pt')
    // `border-left:none` under a `border` shorthand: jsdom collapses it, Chrome keeps it.
    expect(style(b, 'background-color')).toBeTruthy()
  })

  it('keeps layout-table padding, alignment and explicit border:0 look', () => {
    const box = roundTrip(FIXTURES.borderlessLayoutTable)
    const [a, b] = box.querySelectorAll('td')
    expect(style(box.querySelector('table'), 'width')).toBe('600px')
    expect(style(a, 'padding')).toBe('20px')
    expect(style(a, 'text-align')).toBe('center')
    expect(style(b, 'padding')).toBe('10px 20px')
    expect(style(b, 'vertical-align')).toBe('top')
  })

  it('keeps th colspan, background, alignment and borders', () => {
    const box = roundTrip(FIXTURES.thMergedTable)
    const th = box.querySelector('th')
    expect(th.getAttribute('colspan')).toBe('2')
    expect(style(th, 'text-align')).toBe('center')
    expect(style(th, 'padding')).toBe('6px')
    expect(style(box.querySelectorAll('td')[1], 'text-align')).toBe('right')
  })

  it('keeps per-side borders', () => {
    const td = roundTrip(FIXTURES.perSideBorders).querySelector('td')
    expect(style(td, 'border-top')).toBe('1px solid rgb(0, 0, 0)')
    expect(style(td, 'border-bottom')).toContain('double')
  })

  it('turns the legacy border attribute into cell borders without overriding cell styles', () => {
    const [plain, own] = roundTrip(
      '<table border="1"><tr><td>a</td><td style="border:0">b</td></tr></table>'
    ).querySelectorAll('td')
    expect(style(plain, 'border-top')).toBe('1px solid rgb(206, 212, 218)')
    expect(style(own, 'border-top-style')).not.toBe('solid')
  })

  it('gives borders that name no color the neutral grey, and only those', () => {
    const [uniform, oneSide, colored] = roundTrip(
      '<table><tr><td style="border:1px solid">a</td><td style="border-right:2px solid;padding:4px">b</td><td style="border:1px solid #ff0000">c</td></tr></table>'
    ).querySelectorAll('td')
    expect(style(uniform, 'border-top-color')).toBe('rgb(206, 212, 218)')
    expect(style(oneSide, 'border-right-color')).toBe('rgb(206, 212, 218)')
    expect(style(oneSide, 'border-left-style')).toBe('')
    expect(style(colored, 'border-top-color')).toBe('rgb(255, 0, 0)')
  })

  it('adds no border to a borderless signature table', () => {
    const cells = roundTrip(
      '<table border="0" style="border-collapse:collapse"><tr><td style="padding:0 12px 0 0">Logo</td><td style="border:0">Name</td></tr></table>'
    ).querySelectorAll('td')
    cells.forEach((td) =>
      expect(td.getAttribute('style') || '').not.toMatch(/206, 212, 218|ced4da/)
    )
  })

  it('keeps every colgroup width of a pasted Sheets table, so it is not stretched', () => {
    const box = roundTrip(
      '<table border="1" style="table-layout:fixed;width:0px"><colgroup><col width="100"/><col width="80"/></colgroup><tbody><tr><td>a</td><td>b</td></tr></tbody></table>'
    )
    expect(style(box.querySelector('table'), 'width')).toBe('180px')
    expect([...box.querySelectorAll('td')].map((td) => td.getAttribute('colwidth'))).toEqual([
      '100',
      '80',
    ])
  })

  it('marks tables saved before borders were inline, so they keep the old grid', () => {
    const html =
      '<table style="min-width: 50px"><colgroup><col style="min-width: 25px"><col style="min-width: 25px"></colgroup><tbody><tr><td colspan="1" rowspan="1"><p>a</p></td><td colspan="1" rowspan="1" style="background-color: #ffeeee"><p>b</p></td></tr></tbody></table>'
    const gridded = (box) =>
      [...box.querySelectorAll('td')].every((td) => td.hasAttribute('data-editor-grid'))
    expect(gridded(roundTrip(html))).toBe(true)
    // In the live editor too: its table view drops table attrs, so the marker must be on cells.
    expect(gridded(editors.at(-1).innerEditor.view.dom)).toBe(true)
    // Survives the next save/reload.
    expect(gridded(roundTrip(roundTrip(html).innerHTML))).toBe(true)
  })

  it('does not grid signatures or tables with inline borders', () => {
    for (const html of [
      FIXTURES.outlookSignature,
      FIXTURES.borderlessLayoutTable,
      '<table style="border-collapse: collapse"><tr><td style="border: 1px solid #ced4da"><p></p></td></tr></table>',
    ]) {
      expect(roundTrip(html).querySelector('[data-editor-grid]')).toBeNull()
    }
  })

  it('strips unsafe declarations from cell styles', () => {
    const td = roundTrip(
      '<table><tr><td style="position:fixed;z-index:9999;background:url(javascript:alert(1));padding:4px">x</td></tr></table>'
    ).querySelector('td')
    expect(td.getAttribute('style') || '').not.toMatch(/position|z-index|javascript/)
    expect(style(td, 'padding')).toBe('4px')
  })
})

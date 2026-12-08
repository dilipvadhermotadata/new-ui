import { describe, it, expect } from 'vitest'
import { cellAttributes } from '../tableCellShared.js'

const widths = (html) => {
  const div = document.createElement('div')
  div.innerHTML = html
  return Array.from(div.querySelectorAll('td'), (td) => cellAttributes.colwidth.parseHTML(td))
}
const row = '<tr><td>a</td><td>b</td><td>c</td></tr>'

describe('colwidth parseHTML', () => {
  it('reads Excel/Sheets <col> widths, including the first column', () => {
    expect(
      widths(
        `<table><colgroup><col width="50"><col width="60"><col width="70"></colgroup>${row}</table>`
      )
    ).toEqual([[50], [60], [70]])
  })

  it('expands LibreOffice <colgroup span width> without <col> children', () => {
    expect(
      widths(
        `<table><colgroup width="85"></colgroup><colgroup span="2" width="64"></colgroup>${row}</table>`
      )
    ).toEqual([[85], [64], [64]])
  })

  it('honours <col span>', () => {
    expect(widths(`<table><colgroup><col span="3" width="40"></colgroup>${row}</table>`)).toEqual([
      [40],
      [40],
      [40],
    ])
  })

  it('prefers the cell own colwidth and returns null when no width is known', () => {
    expect(widths(`<table><tr><td colwidth="90,10">a</td><td>b</td></tr></table>`)).toEqual([
      [90, 10],
      null,
    ])
  })
})

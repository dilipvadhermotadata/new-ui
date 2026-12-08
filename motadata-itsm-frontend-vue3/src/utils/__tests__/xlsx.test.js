// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import JSZip from 'jszip'
import { buildXlsxBlob } from '../xlsx'

const readSheet = async (rows) => {
  const zip = await JSZip.loadAsync(await buildXlsxBlob(rows))
  return zip.file('xl/worksheets/sheet1.xml').async('string')
}

describe('buildXlsxBlob', () => {
  it('produces a workbook with the five parts Excel requires', async () => {
    const zip = await JSZip.loadAsync(await buildXlsxBlob([['a']]))

    const parts = Object.keys(zip.files)
      .filter((name) => !zip.files[name].dir)
      .sort()

    expect(parts).toEqual([
      '[Content_Types].xml',
      '_rels/.rels',
      'xl/_rels/workbook.xml.rels',
      'xl/workbook.xml',
      'xl/worksheets/sheet1.xml',
    ])
  })

  it('reports the xlsx mime type on the blob', async () => {
    const blob = await buildXlsxBlob([['a']])
    expect(blob.type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  })

  it('writes every value as an inline string so "007" stays text', async () => {
    const sheet = await readSheet([['Code'], ['007'], ['1-2']])

    expect(sheet).toContain('t="inlineStr"')
    expect(sheet).toContain('<t xml:space="preserve">007</t>')
    expect(sheet).toContain('<t xml:space="preserve">1-2</t>')
    expect(sheet).not.toContain('<v>')
  })

  it('escapes XML-significant characters in cell text', async () => {
    const sheet = await readSheet([['a & b'], ['<tag>'], ['"quoted"']])

    expect(sheet).toContain('a &amp; b')
    expect(sheet).toContain('&lt;tag&gt;')
    expect(sheet).not.toMatch(/<t xml:space="preserve">[^<]*<tag>/)
  })

  it('strips control characters XML forbids but keeps tab and newline', async () => {
    const bell = String.fromCharCode(7) // illegal in XML text
    const sheet = await readSheet([[`a${bell}bc`], ['line1\nline2\tend']])

    expect(sheet).toContain('abc')
    expect(sheet).not.toContain(String.fromCharCode(7))
    expect(sheet).toContain('line1\nline2\tend')
  })

  it('emits an empty cell for blank values so columns stay aligned', async () => {
    const sheet = await readSheet([
      ['L1', 'L2'],
      ['x', ''],
      ['', null],
      ['', undefined],
    ])

    // 4 rows, and the blanks render as self-closing cells rather than being dropped
    expect(sheet.match(/<row>/g)).toHaveLength(4)
    expect(sheet).toContain('<c/>')
  })

  it('handles an empty sheet without producing invalid xml', async () => {
    const sheet = await readSheet([])

    expect(sheet).toContain('<sheetData></sheetData>')
    expect(sheet).toContain('</worksheet>')
  })

  it('names the sheet so Excel has a tab to show', async () => {
    const zip = await JSZip.loadAsync(await buildXlsxBlob([['a']]))
    const workbook = await zip.file('xl/workbook.xml').async('string')

    expect(workbook).toContain('name="Sheet1"')
    expect(workbook).toContain('r:id="rId1"')
  })
})

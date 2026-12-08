// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { File } from 'node:buffer'
import JSZip from 'jszip'
import { parseCsv, readSpreadsheetRows } from '../spreadsheet-reader'
import { buildXlsxBlob, readXlsxRows } from '../xlsx'

const SHEET_NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
const WORKBOOK = `<workbook ${SHEET_NS} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Second" sheetId="2" r:id="rId9"/><sheet name="Other" sheetId="1" r:id="rId1"/></sheets></workbook>`
const RELS = `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId9" Target="/xl/worksheets/sheet2.xml"/></Relationships>`

const buildWorkbook = ({ sheet, sharedStrings }) => {
  const zip = new JSZip()
  zip.file('xl/workbook.xml', WORKBOOK)
  zip.file('xl/_rels/workbook.xml.rels', RELS)
  zip.file('xl/worksheets/sheet1.xml', `<worksheet ${SHEET_NS}><sheetData/></worksheet>`)
  zip.file(
    'xl/worksheets/sheet2.xml',
    `<worksheet ${SHEET_NS}><sheetData>${sheet}</sheetData></worksheet>`
  )
  if (sharedStrings) {
    zip.file('xl/sharedStrings.xml', `<sst ${SHEET_NS}>${sharedStrings}</sst>`)
  }
  return zip.generateAsync({ type: 'uint8array' })
}

describe('parseCsv', () => {
  it('opens a quoted cell after a space following the comma', () => {
    expect(parseCsv('a, "b,c"\n "d"')).toEqual([['a', 'b,c'], ['d']])
  })

  it('splits rows and cells', () => {
    expect(parseCsv('a,b\n1,2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })

  it('handles CRLF and a trailing line break without adding a row', () => {
    expect(parseCsv('a,b\r\n1,2\r\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })

  it('strips the UTF-8 BOM so the first header still matches', () => {
    expect(parseCsv('\uFEFFHost Name\nh1')[0]).toEqual(['Host Name'])
  })

  it('keeps commas, escaped quotes and line breaks inside quoted cells', () => {
    expect(parseCsv('"a,b","say ""hi""","x\ny"')).toEqual([['a,b', 'say "hi"', 'x\ny']])
  })

  it('keeps empty cells so columns stay aligned', () => {
    expect(parseCsv('a,,c\n,,')).toEqual([
      ['a', '', 'c'],
      ['', '', ''],
    ])
  })

  it('returns no rows for empty input', () => {
    expect(parseCsv('')).toEqual([])
  })
})

describe('readXlsxRows', () => {
  it('reads back what the app exports (inline strings)', async () => {
    const blob = await buildXlsxBlob([
      ['Host Name', 'IP Address'],
      ['h1', '10.0.0.1'],
    ])
    expect(await readXlsxRows(blob)).toEqual([
      ['Host Name', 'IP Address'],
      ['h1', '10.0.0.1'],
    ])
  })

  it('resolves shared strings from the first sheet, including an absolute target', async () => {
    const data = await buildWorkbook({
      sharedStrings: '<si><t>Host</t></si><si><r><t>h</t></r><r><t>1</t></r></si>',
      sheet: '<row><c r="A1" t="s"><v>0</v></c></row><row><c r="A2" t="s"><v>1</v></c></row>',
    })
    expect(await readXlsxRows(data)).toEqual([['Host'], ['h1']])
  })

  it('ignores phonetic guide text in shared strings', async () => {
    const data = await buildWorkbook({
      sharedStrings: '<si><t>Host</t><rPh sb="0" eb="1"><t>ignored</t></rPh></si>',
      sheet: '<row><c r="A1" t="s"><v>0</v></c></row>',
    })
    expect(await readXlsxRows(data)).toEqual([['Host']])
  })

  it('places values by cell reference when empty cells are omitted', async () => {
    const data = await buildWorkbook({
      sheet: '<row><c r="A1" t="str"><v>a</v></c><c r="C1" t="str"><v>c</v></c></row>',
    })
    expect(await readXlsxRows(data)).toEqual([['a', '', 'c']])
  })

  it('expands numbers stored in scientific notation and drops error cells', async () => {
    const data = await buildWorkbook({
      sheet:
        '<row><c r="A1"><v>1.23E+5</v></c><c r="B1"><v>5034441</v></c><c r="C1" t="e"><v>#N/A</v></c></row>',
    })
    expect(await readXlsxRows(data)).toEqual([['123000', '5034441', '']])
  })

  it('rejects data that is not a workbook', async () => {
    await expect(readXlsxRows(new TextEncoder().encode('not a zip'))).rejects.toThrow()
  })

  it('rejects a zip with no workbook inside', async () => {
    const zip = new JSZip()
    zip.file('readme.txt', 'hello')
    await expect(readXlsxRows(await zip.generateAsync({ type: 'uint8array' }))).rejects.toThrow()
  })
})

// jsdom's File has no text()/arrayBuffer(), which every supported browser provides,
// so these use Node's File
const bufferOf = (blob) =>
  new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.readAsArrayBuffer(blob)
  })

describe('readSpreadsheetRows', () => {
  it('parses a .csv file and leaves out blank rows', async () => {
    const file = new File(['Host,IP\n\n , \nh1,10.0.0.1\n'], 'list.CSV', { type: 'text/csv' })
    expect(await readSpreadsheetRows(file)).toEqual([
      ['Host', 'IP'],
      ['h1', '10.0.0.1'],
    ])
  })

  it('parses an .xlsx file', async () => {
    // Node's File would hand JSZip an ArrayBuffer from another realm, which it rejects
    const buffer = await bufferOf(await buildXlsxBlob([['Host'], ['h1']]))
    const file = { name: 'list.xlsx', arrayBuffer: async () => buffer }
    expect(await readSpreadsheetRows(file)).toEqual([['Host'], ['h1']])
  })

  it('returns no rows for an empty file', async () => {
    expect(await readSpreadsheetRows(new File([''], 'empty.csv'))).toEqual([])
  })

  it('rejects a corrupt .xlsx file', async () => {
    await expect(readSpreadsheetRows(new File(['nope'], 'bad.xlsx'))).rejects.toThrow()
  })
})

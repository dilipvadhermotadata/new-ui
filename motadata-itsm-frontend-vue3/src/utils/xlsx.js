import JSZip from 'jszip'

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const SHEET_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const RELATIONSHIP_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

// Excel refuses the file if any of these are missing. None depend on the data.
const BOILERPLATE = {
  '[Content_Types].xml': `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${XLSX_MIME}.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
  '_rels/.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  'xl/workbook.xml': `${HEAD}<workbook xmlns="${SHEET_NS}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  'xl/_rels/workbook.xml.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
}

// & and < must be escaped in element text, > by convention; then drop the
// control chars XML forbids outright (tab, newline and CR stay)
const escapeText = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')

const toCell = (value) =>
  value === null || value === undefined || value === ''
    ? '<c/>'
    : `<c t="inlineStr"><is><t xml:space="preserve">${escapeText(value)}</t></is></c>`

const toSheet = (rows) =>
  `${HEAD}<worksheet xmlns="${SHEET_NS}"><sheetData>` +
  rows.map((row) => `<row>${row.map(toCell).join('')}</row>`).join('') +
  `</sheetData></worksheet>`

/** `rows` are arrays of cell values; the first row is the header. */
export function buildXlsxBlob(rows) {
  const zip = new JSZip()
  Object.entries(BOILERPLATE).forEach(([path, xml]) => zip.file(path, xml))
  zip.file('xl/worksheets/sheet1.xml', toSheet(rows))
  return zip.generateAsync({ type: 'blob', mimeType: XLSX_MIME })
}

const parseXml = (xml) => {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length) {
    throw new Error('Invalid spreadsheet XML')
  }
  return doc
}

const byTag = (node, tag) => Array.from(node.getElementsByTagNameNS('*', tag))

// <rPh> phonetic guides also hold <t> nodes, but they aren't part of the visible text
const textOf = (node) =>
  byTag(node, 't')
    .filter((t) => t.parentNode.localName !== 'rPh')
    .map((t) => t.textContent)
    .join('')

const columnIndexOf = (ref, fallback) => {
  const letters = /^[A-Z]+/.exec(ref || '')
  if (!letters) {
    return fallback
  }
  return [...letters[0]].reduce((index, c) => index * 26 + c.charCodeAt(0) - 64, 0) - 1
}

const toCellValue = (cell, sharedStrings) => {
  const type = cell.getAttribute('t')
  if (type === 'inlineStr') {
    return textOf(cell)
  }
  const raw = byTag(cell, 'v')[0]?.textContent ?? ''
  if (type === 's') {
    return sharedStrings[Number(raw)] ?? ''
  }
  if (type === 'e') {
    return ''
  }
  if (type === 'str' || type === 'b' || raw === '' || Number.isNaN(Number(raw))) {
    return raw
  }
  // Large numbers are stored in scientific notation, which would never match an ID
  return String(Number(raw))
}

const firstSheetPath = async (zip) => {
  const workbook = parseXml(await zip.file('xl/workbook.xml').async('string'))
  const relId = byTag(workbook, 'sheet')[0].getAttributeNS(RELATIONSHIP_NS, 'id')
  const rels = parseXml(await zip.file('xl/_rels/workbook.xml.rels').async('string'))
  const target = byTag(rels, 'Relationship')
    .find((rel) => rel.getAttribute('Id') === relId)
    .getAttribute('Target')
  return target.startsWith('/') ? target.slice(1) : `xl/${target}`
}

/** Reads the first worksheet of an .xlsx into arrays of string cell values. */
export async function readXlsxRows(buffer) {
  const zip = await JSZip.loadAsync(buffer)
  const sharedStringsFile = zip.file('xl/sharedStrings.xml')
  const sharedStrings = sharedStringsFile
    ? byTag(parseXml(await sharedStringsFile.async('string')), 'si').map(textOf)
    : []
  const sheet = parseXml(await zip.file(await firstSheetPath(zip)).async('string'))
  return byTag(sheet, 'row').map((rowNode) => {
    const row = []
    byTag(rowNode, 'c').forEach((cell, position) => {
      // Empty cells may be omitted, so a value's position comes from its reference
      row[columnIndexOf(cell.getAttribute('r'), position)] = toCellValue(cell, sharedStrings)
    })
    return Array.from(row, (value) => value ?? '')
  })
}

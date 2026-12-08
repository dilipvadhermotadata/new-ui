/** RFC 4180 parser; quoted cells may contain commas, quotes and line breaks. */
export function parseCsv(text) {
  const input = text.replace(/^\uFEFF/, '')
  const rows = []
  let row = []
  let cell = ''
  let quoted = false

  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        cell += '"'
        i++
      } else if (char === '"') {
        quoted = false
      } else {
        cell += char
      }
    } else if (char === '"' && !cell.trim()) {
      // A space after the comma (`a, "b"`) still opens a quoted cell
      cell = ''
      quoted = true
    } else if (char === ',') {
      row.push(cell)
      cell = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') {
        i++
      }
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else {
      cell += char
    }
  }
  if (cell || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

const isBlankRow = (row) => row.every((cell) => !String(cell).trim())

/** Reads a local .csv or .xlsx file into rows, leaving out rows with no content. */
export async function readSpreadsheetRows(file) {
  let rows
  if (/\.csv$/i.test(file.name)) {
    rows = parseCsv(await file.text())
  } else {
    // loaded on demand so jszip stays out of the main bundle
    const { readXlsxRows } = await import('./xlsx')
    rows = await readXlsxRows(await file.arrayBuffer())
  }
  return rows.filter((row) => !isBlankRow(row))
}

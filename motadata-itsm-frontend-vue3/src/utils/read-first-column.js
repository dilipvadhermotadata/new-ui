const decoder = new TextDecoder()

async function inflate(bytes, method) {
  if (method === 0) return decoder.decode(bytes)
  const stream = new Response(bytes).body.pipeThrough(new DecompressionStream('deflate-raw'))
  return new Response(stream).text()
}

// Minimal zip reader: sizes come from the central directory so streamed entries (data descriptors) still work.
async function readZipEntries(buffer, wanted) {
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)
  let eocd = bytes.length - 22
  while (eocd >= 0 && view.getUint32(eocd, true) !== 0x06054b50) eocd--
  if (eocd < 0) throw new Error('Not a zip file')

  const entries = {}
  let p = view.getUint32(eocd + 16, true)
  for (let i = view.getUint16(eocd + 10, true); i > 0; i--) {
    const method = view.getUint16(p + 10, true)
    const size = view.getUint32(p + 20, true)
    const nameLen = view.getUint16(p + 28, true)
    const local = view.getUint32(p + 42, true)
    const name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLen))
    if (wanted.includes(name)) {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
      entries[name] = await inflate(bytes.subarray(start, start + size), method)
    }
    p += 46 + nameLen + view.getUint16(p + 30, true) + view.getUint16(p + 32, true)
  }
  return entries
}

const byTag = (node, tag) => [...node.getElementsByTagNameNS('*', tag)]

// ponytail: reads sheet1.xml, which is the first sheet unless the workbook's sheets were reordered.
async function readXlsxFirstColumn(file) {
  const SHEET = 'xl/worksheets/sheet1.xml'
  const STRINGS = 'xl/sharedStrings.xml'
  const entries = await readZipEntries(await file.arrayBuffer(), [SHEET, STRINGS])
  const parse = (xml) => new DOMParser().parseFromString(xml, 'application/xml')
  const shared = entries[STRINGS]
    ? byTag(parse(entries[STRINGS]), 'si').map((si) => si.textContent)
    : []

  return byTag(parse(entries[SHEET] || ''), 'c')
    .filter((c) => /^A\d+$/.test(c.getAttribute('r')))
    .map((c) => {
      const type = c.getAttribute('t')
      if (type === 'inlineStr') return byTag(c, 'is')[0]?.textContent ?? ''
      const value = byTag(c, 'v')[0]?.textContent ?? ''
      return type === 's' ? (shared[Number(value)] ?? '') : value
    })
    .map((value) => value.trim())
}

/** First-column values of a .csv or .xlsx file, header row included; null for other formats. */
export async function readFirstColumn(file) {
  if (/\.csv$/i.test(file.name)) {
    const text = await file.text()
    return text.split(/\r?\n/).map((line) => line.split(',')[0].replace(/"/g, '').trim())
  }
  if (/\.xlsx$/i.test(file.name)) return readXlsxFirstColumn(file)
  return null
}

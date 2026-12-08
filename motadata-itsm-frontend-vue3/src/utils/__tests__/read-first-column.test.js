import { describe, it, expect } from 'vitest'
import { readFirstColumn } from '../read-first-column'

const encoder = new TextEncoder()

const deflateRaw = async (bytes) =>
  new Uint8Array(
    await new Response(
      new Response(bytes).body.pipeThrough(new CompressionStream('deflate-raw'))
    ).arrayBuffer()
  )

// Builds a real zip; CRCs are left zero because the reader never checks them.
async function buildZip(files, { deflate }) {
  const locals = []
  const centrals = []
  let offset = 0
  for (const [name, content] of Object.entries(files)) {
    const nameBytes = encoder.encode(name)
    const raw = encoder.encode(content)
    const data = deflate ? await deflateRaw(raw) : raw
    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(8, deflate ? 8 : 0, true)
    local.setUint32(18, data.length, true)
    local.setUint32(22, raw.length, true)
    local.setUint16(26, nameBytes.length, true)
    const central = new DataView(new ArrayBuffer(46))
    central.setUint32(0, 0x02014b50, true)
    central.setUint16(10, deflate ? 8 : 0, true)
    central.setUint32(20, data.length, true)
    central.setUint32(24, raw.length, true)
    central.setUint16(28, nameBytes.length, true)
    central.setUint32(42, offset, true)
    locals.push(new Uint8Array(local.buffer), nameBytes, data)
    centrals.push(new Uint8Array(central.buffer), nameBytes)
    offset += 30 + nameBytes.length + data.length
  }
  const cdSize = centrals.reduce((sum, part) => sum + part.length, 0)
  const eocd = new DataView(new ArrayBuffer(22))
  eocd.setUint32(0, 0x06054b50, true)
  eocd.setUint16(10, Object.keys(files).length, true)
  eocd.setUint32(12, cdSize, true)
  eocd.setUint32(16, offset, true)
  return concat([...locals, ...centrals, new Uint8Array(eocd.buffer)])
}

function concat(parts) {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  parts.reduce((at, part) => (out.set(part, at), at + part.length), 0)
  return out
}

const asFile = (bytes, name) => ({ name, arrayBuffer: () => Promise.resolve(bytes.slice().buffer) })

const xlsxFiles = {
  'xl/sharedStrings.xml':
    '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<si><t>Email</t></si><si><r><t>a@</t></r><r><t>x.com</t></r></si></sst>',
  'xl/worksheets/sheet1.xml':
    '<x:worksheet xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><x:sheetData>' +
    '<x:row r="1"><x:c r="A1" t="s"><x:v>0</x:v></x:c><x:c r="B1" t="inlineStr"><x:is><x:t>Name</x:t></x:is></x:c></x:row>' +
    '<x:row r="2"><x:c r="A2" t="s"><x:v>1</x:v></x:c></x:row>' +
    '<x:row r="3"><x:c r="A3" t="inlineStr"><x:is><x:t> b@y.com </x:t></x:is></x:c></x:row>' +
    '</x:sheetData></x:worksheet>',
}

describe('readFirstColumn', () => {
  it('reads the first CSV column, stripping quotes', async () => {
    const file = {
      name: 'e.CSV',
      text: () => Promise.resolve('Email,Name\r\n"a@x.com",A\nb@y.com'),
    }
    expect(await readFirstColumn(file)).toEqual(['Email', 'a@x.com', 'b@y.com'])
  })

  it.each([false, true])('reads column A of an xlsx (deflate=%s)', async (deflate) => {
    const file = asFile(await buildZip(xlsxFiles, { deflate }), 'emails.xlsx')
    expect(await readFirstColumn(file)).toEqual(['Email', 'a@x.com', 'b@y.com'])
  })

  it('returns null for unsupported formats', async () => {
    expect(await readFirstColumn({ name: 'emails.xls' })).toBeNull()
  })

  it('rejects an xlsx that is not a zip', async () => {
    const file = asFile(encoder.encode('not a zip at all, definitely not'), 'bad.xlsx')
    await expect(readFirstColumn(file)).rejects.toThrow('Not a zip file')
  })
})

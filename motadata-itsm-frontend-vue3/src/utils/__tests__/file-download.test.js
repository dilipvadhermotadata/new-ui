// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/fn', () => ({
  downloadLinkGenerator: vi.fn((id) => `/api/file/download/${id}`),
}))

import {
  downloadFileApi,
  downloadFromUrl,
  downloadLinkGenerator,
  toCsv,
  buildExportBlob,
} from '../file-download'

describe('file-download', () => {
  let mockLink

  beforeEach(() => {
    vi.clearAllMocks()

    // Mock DOM elements
    mockLink = {
      href: '',
      download: '',
      target: '',
      click: vi.fn(),
      setAttribute: vi.fn(),
    }
    vi.spyOn(document, 'createElement').mockReturnValue(mockLink)
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => {})
    vi.spyOn(document.body, 'removeChild').mockImplementation(() => {})

    // Mock URL APIs
    window.URL.createObjectURL = vi.fn(() => 'blob:http://localhost/mock-blob')
    window.URL.revokeObjectURL = vi.fn()
  })

  describe('downloadFileApi', () => {
    it('calls API with correct endpoint', async () => {
      Api.get.mockResolvedValueOnce({
        data: new Blob(['test']),
        headers: { 'content-type': 'application/pdf' },
      })

      await downloadFileApi('123', 'test.pdf')

      expect(Api.get).toHaveBeenCalledWith('/file/download/123', {
        responseType: 'blob',
        notify: false,
      })
    })

    it('creates a download link and triggers click', async () => {
      Api.get.mockResolvedValueOnce({
        data: new Blob(['test content']),
        headers: { 'content-type': 'text/plain' },
      })

      await downloadFileApi('456', 'readme.txt')

      expect(document.createElement).toHaveBeenCalledWith('a')
      expect(mockLink.click).toHaveBeenCalled()
    })

    it('uses provided filename for download', async () => {
      Api.get.mockResolvedValueOnce({
        data: new Blob(['data']),
        headers: { 'content-type': 'application/octet-stream' },
      })

      await downloadFileApi('789', 'report.xlsx')

      expect(mockLink.download).toBe('report.xlsx')
    })

    it('uses fallback filename when none provided', async () => {
      Api.get.mockResolvedValueOnce({
        data: new Blob(['data']),
        headers: { 'content-type': 'application/octet-stream' },
      })

      await downloadFileApi('789')

      expect(mockLink.download).toBe('file_789')
    })

    it('cleans up blob URL after download', async () => {
      Api.get.mockResolvedValueOnce({
        data: new Blob(['data']),
        headers: { 'content-type': 'text/plain' },
      })

      await downloadFileApi('123', 'file.txt')

      expect(window.URL.revokeObjectURL).toHaveBeenCalledWith('blob:http://localhost/mock-blob')
    })

    it('removes link element from DOM after download', async () => {
      Api.get.mockResolvedValueOnce({
        data: new Blob(['data']),
        headers: { 'content-type': 'text/plain' },
      })

      await downloadFileApi('123', 'file.txt')

      expect(document.body.removeChild).toHaveBeenCalledWith(mockLink)
    })

    it('throws error when API call fails', async () => {
      Api.get.mockRejectedValueOnce(new Error('Network error'))

      await expect(downloadFileApi('123', 'file.txt')).rejects.toThrow('Network error')
    })

    it('uses application/octet-stream when content-type header is missing', async () => {
      Api.get.mockResolvedValueOnce({
        data: new Blob(['data']),
        headers: {},
      })

      await downloadFileApi('123', 'file.bin')

      // Should not throw
      expect(mockLink.click).toHaveBeenCalled()
    })
  })

  describe('downloadFromUrl', () => {
    it('creates a link with the given URL', () => {
      downloadFromUrl('https://example.com/file.pdf', 'file.pdf')

      expect(document.createElement).toHaveBeenCalledWith('a')
      expect(mockLink.href).toBe('https://example.com/file.pdf')
    })

    it('sets download filename', () => {
      downloadFromUrl('https://example.com/file.pdf', 'my-file.pdf')

      expect(mockLink.download).toBe('my-file.pdf')
    })

    it('uses default filename when none provided', () => {
      downloadFromUrl('https://example.com/file.pdf')

      expect(mockLink.download).toBe('download')
    })

    it('sets target to _blank', () => {
      downloadFromUrl('https://example.com/file.pdf', 'file.pdf')

      expect(mockLink.target).toBe('_blank')
    })

    it('triggers click on the link', () => {
      downloadFromUrl('https://example.com/file.pdf', 'file.pdf')

      expect(mockLink.click).toHaveBeenCalled()
    })

    it('removes link from DOM after click', () => {
      downloadFromUrl('https://example.com/file.pdf', 'file.pdf')

      expect(document.body.removeChild).toHaveBeenCalledWith(mockLink)
    })
  })

  describe('downloadLinkGenerator', () => {
    it('is re-exported from fn.js', () => {
      expect(downloadLinkGenerator).toBeDefined()
      expect(typeof downloadLinkGenerator).toBe('function')
    })
  })
})

describe('toCsv', () => {
  it('escapes commas, quotes and newlines; leaves plain values bare', () => {
    expect(
      toCsv([['Option Value'], ['plain'], ['a,b'], ['say "hi"'], ['line1\nline2'], ['']])
    ).toBe('Option Value\r\nplain\r\n"a,b"\r\n"say ""hi"""\r\n"line1\nline2"\r\n')
  })

  it('renders null and undefined cells as empty', () => {
    expect(toCsv([[null, undefined, 0]])).toBe(',,0')
  })
})

describe('buildExportBlob', () => {
  it('writes a readable xlsx whose sheet escapes XML and keeps values as text', async () => {
    const blob = await buildExportBlob([['Option Value'], ['a & b'], ['<tag>'], ['007']], 'excel')

    const JSZip = (await import('jszip')).default
    const zip = await JSZip.loadAsync(blob)
    const sheet = await zip.file('xl/worksheets/sheet1.xml').async('string')

    expect(sheet).toContain('<t xml:space="preserve">a &amp; b</t>')
    expect(sheet).toContain('<t xml:space="preserve">&lt;tag&gt;</t>')
    // inlineStr keeps a leading-zero value from becoming the number 7
    expect(sheet).toContain('t="inlineStr"')
    expect(sheet).toContain('<t xml:space="preserve">007</t>')
    expect(sheet).toContain('<row><c t="inlineStr">')
    expect(await zip.file('xl/workbook.xml').async('string')).toContain('Sheet1')
    // the refactor rebuilt these from shared constants - pin the exact strings
    expect(await zip.file('[Content_Types].xml').async('string')).toContain(
      'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"'
    )
    expect(await zip.file('_rels/.rels').async('string')).toContain(
      'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument"'
    )
    expect(await zip.file('xl/_rels/workbook.xml.rels').async('string')).toContain(
      'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet"'
    )
  })
})

// jsdom's Blob has no .text(), and its text decoder swallows the BOM - read bytes
const readBlobBytes = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(new Uint8Array(reader.result))
    reader.onerror = reject
    reader.readAsArrayBuffer(blob)
  })

describe('buildExportBlob - csv branch', () => {
  it('writes a UTF-8 BOM so Excel reads accented values correctly', async () => {
    const blob = await buildExportBlob([['Location (L1)'], ['Zurich']], 'csv')
    expect(blob.type).toBe('text/csv;charset=utf-8;')

    const bytes = await readBlobBytes(blob)
    expect([bytes[0], bytes[1], bytes[2]]).toEqual([0xef, 0xbb, 0xbf])
    expect(new TextDecoder().decode(bytes.slice(3))).toBe('Location (L1)\r\nZurich')
  })

  it('defaults to csv for any format that is not excel', async () => {
    const blob = await buildExportBlob([['a']], undefined)
    expect(blob.type).toBe('text/csv;charset=utf-8;')
  })

  it('returns an xlsx blob when excel is chosen', async () => {
    const blob = await buildExportBlob([['a']], 'excel')
    expect(blob.type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  })
})

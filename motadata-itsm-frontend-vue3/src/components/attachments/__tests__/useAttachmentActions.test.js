import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

const accessToken = ref('tok-1')
let resolveDownload
const attachmentDownloadApi = vi.fn(() => new Promise((resolve) => (resolveDownload = resolve)))

vi.mock('@/data/attachment', () => ({
  attachmentDownloadApi: (...args) => attachmentDownloadApi(...args),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ accessToken }),
}))

import { useAttachmentActions } from '../useAttachmentActions'

const FILE = {
  realName: 'diagram.pdf',
  refFileName: 'ref-1',
  downloadApi: '/api/download/ref-1',
}

describe('useAttachmentActions', () => {
  beforeEach(() => {
    accessToken.value = 'tok-1'
    attachmentDownloadApi.mockClear()
  })

  describe('url completion', () => {
    it('completes a url left ending in `mid=` with the access token', () => {
      const { urlFor, previewUrlFor } = useAttachmentActions()
      expect(urlFor({ url: 'https://host/file?mid=' })).toBe('https://host/file?mid=tok-1')
      expect(previewUrlFor({ previewUrl: 'https://host/preview?mid=' })).toBe(
        'https://host/preview?mid=tok-1'
      )
    })

    it('leaves an already-complete url untouched', () => {
      const { urlFor } = useAttachmentActions()
      expect(urlFor({ url: 'https://host/file?mid=other' })).toBe('https://host/file?mid=other')
    })

    // An anonymous session must still produce a usable string rather than
    // `...mid=undefined`, which the server reads as a bad token.
    it('appends an empty string when no token is available', () => {
      accessToken.value = null
      const { urlFor } = useAttachmentActions()
      expect(urlFor({ url: 'https://host/file?mid=' })).toBe('https://host/file?mid=')
    })

    it('survives a missing file or a missing url', () => {
      const { urlFor, previewUrlFor } = useAttachmentActions()
      expect(urlFor(undefined)).toBeUndefined()
      expect(previewUrlFor({})).toBeUndefined()
    })
  })

  describe('download', () => {
    it('calls the download api with the file handle and its display name', async () => {
      const { download } = useAttachmentActions()
      const pending = download(FILE)
      expect(attachmentDownloadApi).toHaveBeenCalledWith('/api/download/ref-1', 'diagram.pdf')
      resolveDownload()
      await pending
    })

    it('flags the file as downloading only while the request is in flight', async () => {
      const { download, isDownloading } = useAttachmentActions()
      expect(isDownloading(FILE)).toBe(false)
      const pending = download(FILE)
      expect(isDownloading(FILE)).toBe(true)
      resolveDownload()
      await pending
      expect(isDownloading(FILE)).toBe(false)
    })

    // Double-clicking a row must not fire a second request against the same file.
    it('ignores a second download while the first is still running', async () => {
      const { download } = useAttachmentActions()
      const pending = download(FILE)
      await download(FILE)
      expect(attachmentDownloadApi).toHaveBeenCalledTimes(1)
      resolveDownload()
      await pending
    })

    it('tracks each file separately', async () => {
      const other = { ...FILE, refFileName: 'ref-2' }
      const { download, isDownloading } = useAttachmentActions()
      const pending = download(FILE)
      expect(isDownloading(other)).toBe(false)
      resolveDownload()
      await pending
    })

    it('does nothing for a file the server gave no download handle', async () => {
      const { download } = useAttachmentActions()
      await download({ realName: 'a.txt', refFileName: 'ref-3' })
      expect(attachmentDownloadApi).not.toHaveBeenCalled()
    })

    // The spinner must clear even when the request fails, or the row stays
    // stuck and un-retryable.
    it('clears the downloading flag when the request rejects', async () => {
      attachmentDownloadApi.mockImplementationOnce(() => Promise.reject(new Error('boom')))
      const { download, isDownloading } = useAttachmentActions()
      await expect(download(FILE)).rejects.toThrow('boom')
      expect(isDownloading(FILE)).toBe(false)
    })
  })
})

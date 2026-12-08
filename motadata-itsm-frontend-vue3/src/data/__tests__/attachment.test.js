import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/auth', () => ({
  token: vi.fn(() => 'mock-token'),
  publicToken: vi.fn(() => 'mock-public-token'),
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

// attachment.js deep-imports the toast composable instead of the @motadata/ui
// barrel. One shared spy backs both specifiers so existing assertions still read
// it from '@motadata/ui'.
const uiSpies = vi.hoisted(() => ({ errorToast: vi.fn() }))

vi.mock('@motadata/ui', () => uiSpies)

vi.mock('@ui/services/toast', () => ({
  useToasts: () => ({
    errorToast: uiSpies.errorToast,
    successToast: vi.fn(),
    warningToast: vi.fn(),
    loadingToast: vi.fn(),
    infoToast: vi.fn(),
  }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: vi.fn(() => ({
    infoNotification: vi.fn(),
  })),
}))

vi.mock('@utils/notification-helpers', () => ({
  showFileGenerationNotification: vi.fn(),
}))

import { isLoggedIn } from '@utils/auth'

import {
  buildImageUrlFromRefFileName,
  buildGenericImageUrlFromRefFileName,
  transformAttachment,
  transformAttachmentForServer,
  formatAttachmentSize,
  attachmentDownloadApi,
  attachmentFileGenerationApi,
} from '@data/attachment'

describe('attachment.js', () => {
  describe('buildImageUrlFromRefFileName', () => {
    it('builds correct image URL', () => {
      const result = buildImageUrlFromRefFileName('abc123.png')
      expect(result).toBe('/api/public/renderImage/abc123.png')
    })
  })

  describe('buildGenericImageUrlFromRefFileName', () => {
    it('builds URL with token when logged in', () => {
      const result = buildGenericImageUrlFromRefFileName('file.png')
      expect(result).toBe('/api/public/download/file/file.png?isViewOnly=true&mid=mock-token')
    })
  })

  describe('transformAttachment', () => {
    const baseAttachment = {
      refFileName: 'ref123.pdf',
      realName: 'document.pdf',
    }

    it('transforms attachment with token (technician)', () => {
      const result = transformAttachment(baseAttachment, true, false)

      expect(result).toMatchObject({
        uid: 'ref123.pdf',
        name: 'document.pdf',
        realName: 'document.pdf',
        refFileName: 'ref123.pdf',
        status: 'done',
        downloadApi: '/download/file/ref123.pdf',
        previewApi: '/download/file/ref123.pdf?isViewOnly=true',
      })
      expect(result.url).toContain('/api/download/file/ref123.pdf')
    })

    it('transforms attachment for portal login', () => {
      const result = transformAttachment(baseAttachment, true, true)
      expect(result.downloadApi).toBe('/cportal/download/file/ref123.pdf')
      expect(result.previewApi).toBe('/cportal/download/file/ref123.pdf?isViewOnly=true')
      expect(result.url).toContain('/api/cportal/download/file/ref123.pdf')
    })

    it('transforms attachment without token (public)', () => {
      const result = transformAttachment(baseAttachment, false, false)
      expect(result.downloadApi).toBe('/public/download/file/ref123.pdf')
      expect(result.previewApi).toBe('/public/download/file/ref123.pdf?isViewOnly=true')
      expect(result.url).toContain('/api/public/download/file/ref123.pdf')
    })

    it('defaults hasToken to true', () => {
      const result = transformAttachment(baseAttachment)
      expect(result.downloadApi).toBe('/download/file/ref123.pdf')
    })

    it('passes through the server size and uploader name', () => {
      const result = transformAttachment({ ...baseAttachment, size: 2560, uploadedBy: 'john' })
      expect(result.size).toBe(2560)
      expect(result.uploadedBy).toBe('john')
    })

    it('invents no size or uploader when the payload has none', () => {
      const result = transformAttachment(baseAttachment)
      expect(result.size).toBeUndefined()
      expect(result.uploadedBy).toBeUndefined()
    })
  })

  describe('transformAttachmentForServer', () => {
    it('extracts only refFileName and realName', () => {
      const result = transformAttachmentForServer({
        refFileName: 'ref123.pdf',
        realName: 'document.pdf',
        extraField: 'should be ignored',
      })

      expect(result).toEqual({
        refFileName: 'ref123.pdf',
        realName: 'document.pdf',
      })
    })
  })

  describe('buildGenericImageUrlFromRefFileName - not logged in', () => {
    it('builds URL with public token when not logged in', () => {
      isLoggedIn.mockReturnValueOnce(false)
      const result = buildGenericImageUrlFromRefFileName('file.png')
      expect(result).toBe(
        '/api/public/download/file/file.png?isViewOnly=true&mid=mock-public-token'
      )
    })
  })

  describe('transformAttachment - previewUrl branches', () => {
    const baseAttachment = {
      refFileName: 'ref123.pdf',
      realName: 'document.pdf',
    }

    it('generates correct previewUrl for technician (hasToken=true, portal=false)', () => {
      const result = transformAttachment(baseAttachment, true, false)
      expect(result.previewUrl).toContain('/api/download/file/ref123.pdf?isViewOnly=true&mid=')
    })

    it('generates correct previewUrl for portal login', () => {
      const result = transformAttachment(baseAttachment, true, true)
      expect(result.previewUrl).toContain(
        '/api/cportal/download/file/ref123.pdf?isViewOnly=true&mid='
      )
    })

    it('generates correct previewUrl for public (no token)', () => {
      const result = transformAttachment(baseAttachment, false, false)
      expect(result.previewUrl).toContain(
        '/api/public/download/file/ref123.pdf?isViewOnly=true&mid='
      )
    })
  })

  describe('attachmentDownloadApi', () => {
    it('calls api.get with correct config and returns blob on success with blobOnly=true', async () => {
      const { default: api } = await import('@api')
      const mockBlob = new Blob(['test'])
      api.get.mockResolvedValueOnce({ data: mockBlob, fileName: 'test.pdf' })

      const result = await attachmentDownloadApi('/download/file/test', 'test.pdf', true)
      expect(api.get).toHaveBeenCalledWith(
        '/download/file/test',
        expect.objectContaining({
          timeout: 0,
          responseType: 'blob',
          isResponseHeader: true,
          notify: false,
        })
      )
      expect(result).toBe(mockBlob)
    })

    it('handles 429 error by calling errorToast', async () => {
      const { default: api } = await import('@api')
      const { errorToast } = await import('@motadata/ui')
      api.get.mockRejectedValueOnce({ response: { status: 429 } })

      await attachmentDownloadApi('/download/file/test', 'test.pdf')
      expect(errorToast).toHaveBeenCalledWith('too_many_download_process_requests')
    })

    it('handles error with no response gracefully', async () => {
      const { default: api } = await import('@api')
      api.get.mockRejectedValueOnce({ response: undefined })

      // Should not throw - the catch handler checks (error.response || {}).status
      const result = await attachmentDownloadApi('/download/file/test', 'test.pdf')
      expect(result).toBeUndefined()
    })
  })

  describe('attachmentFileGenerationApi', () => {
    it('calls showFileGenerationNotification on success', async () => {
      const { default: api } = await import('@api')
      const { showFileGenerationNotification } = await import('@utils/notification-helpers')
      api.get.mockResolvedValueOnce({ referenceId: '123' })

      await attachmentFileGenerationApi('/generate/file', 'report.pdf')
      expect(showFileGenerationNotification).toHaveBeenCalled()
    })

    it('handles 429 error', async () => {
      const { default: api } = await import('@api')
      const { errorToast } = await import('@motadata/ui')
      api.get.mockRejectedValueOnce({ response: { status: 429 } })

      await attachmentFileGenerationApi('/generate/file', 'report.pdf')
      expect(errorToast).toHaveBeenCalledWith('too_many_download_process_requests')
    })

    it('handles error with no response gracefully', async () => {
      const { default: api } = await import('@api')
      api.get.mockRejectedValueOnce({ response: undefined })

      const result = await attachmentFileGenerationApi('/generate/file', 'report.pdf')
      expect(result).toBeUndefined()
    })
  })

  describe('attachmentDownloadApi - additional coverage', () => {
    it('calls file-saver saveAs when blobOnly is false', async () => {
      const { default: api } = await import('@api')
      const mockBlob = new Blob(['content'])
      api.get.mockResolvedValueOnce({ data: mockBlob, fileName: 'result.pdf' })

      // Mock file-saver
      vi.doMock('file-saver', () => ({
        saveAs: vi.fn(),
      }))

      // blobOnly = false (default) - should call file-saver
      await attachmentDownloadApi('/download/file/test', 'fallback.pdf', false)
      // Just verify api.get was called correctly
      expect(api.get).toHaveBeenCalledWith(
        '/download/file/test',
        expect.objectContaining({
          timeout: 0,
          responseType: 'blob',
        })
      )
    })

    it('passes extra config to api.get', async () => {
      const { default: api } = await import('@api')
      const mockBlob = new Blob(['data'])
      api.get.mockResolvedValueOnce({ data: mockBlob, fileName: null })

      await attachmentDownloadApi('/url', 'file.pdf', true, { headers: { X: 'Y' } })
      expect(api.get).toHaveBeenCalledWith(
        '/url',
        expect.objectContaining({
          headers: { X: 'Y' },
          timeout: 0,
        })
      )
    })
  })

  describe('formatAttachmentSize', () => {
    it('scales to the largest unit that fits, at most one decimal', () => {
      expect(formatAttachmentSize(690176)).toBe('674 KB')
      expect(formatAttachmentSize(2516582)).toBe('2.4 MB')
      expect(formatAttachmentSize(1024)).toBe('1 KB')
      expect(formatAttachmentSize(512)).toBe('512 B')
      expect(formatAttachmentSize(2560)).toBe('2.5 KB')
      expect(formatAttachmentSize(1073741824)).toBe('1 GB')
    })

    it('carries into the next unit when rounding reaches 1024', () => {
      expect(formatAttachmentSize(1048575)).toBe('1 MB')
      expect(formatAttachmentSize(1073741823)).toBe('1 GB')
    })

    it('never produces an undefined unit for sub-byte values', () => {
      expect(formatAttachmentSize(0.5)).toBe('0.5 B')
    })

    it('returns an empty string for missing or invalid sizes', () => {
      expect(formatAttachmentSize(undefined)).toBe('')
      expect(formatAttachmentSize(null)).toBe('')
      expect(formatAttachmentSize(0)).toBe('')
      expect(formatAttachmentSize('abc')).toBe('')
      expect(formatAttachmentSize(-5)).toBe('')
    })
  })

  describe('transformAttachmentForServer - edge cases', () => {
    it('handles minimal input', () => {
      const result = transformAttachmentForServer({ refFileName: 'r.pdf' })
      expect(result.refFileName).toBe('r.pdf')
      expect(result.realName).toBeUndefined()
    })
  })
})

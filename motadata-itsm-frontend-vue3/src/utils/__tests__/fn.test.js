// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest'
import { downloadLinkGenerator } from '@utils/file-download'

describe('fn utilities', () => {
  describe('downloadLinkGenerator', () => {
    it('creates an anchor element with correct attributes and dispatches event', () => {
      const mockEvent = { initMouseEvent: vi.fn() }
      const mockLink = document.createElement('a')
      vi.spyOn(mockLink, 'dispatchEvent').mockImplementation(() => true)
      vi.spyOn(document, 'createElement').mockReturnValue(mockLink)
      vi.spyOn(document, 'createEvent').mockReturnValue(mockEvent)

      downloadLinkGenerator('https://example.com/file.pdf', 'test.pdf')

      expect(mockLink.getAttribute('href')).toBe('https://example.com/file.pdf')
      expect(mockLink.getAttribute('download')).toBe('test.pdf')
      expect(mockEvent.initMouseEvent).toHaveBeenCalledWith(
        'click', true, true, window, 1, 0, 0, 0, 0,
        false, false, false, false, 0, null
      )
      expect(mockLink.dispatchEvent).toHaveBeenCalledWith(mockEvent)

      vi.restoreAllMocks()
    })
  })
})

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { makeFullScreen, exitFullScreen } from '@utils/fullscreen'

describe('fullscreen utilities', () => {
  describe('makeFullScreen', () => {
    it('calls requestFullscreen when available', () => {
      const element = { requestFullscreen: vi.fn() }
      makeFullScreen(element)
      expect(element.requestFullscreen).toHaveBeenCalled()
    })

    it('falls back to mozRequestFullScreen', () => {
      const element = { mozRequestFullScreen: vi.fn() }
      makeFullScreen(element)
      expect(element.mozRequestFullScreen).toHaveBeenCalled()
    })

    it('falls back to webkitRequestFullscreen', () => {
      const element = { webkitRequestFullscreen: vi.fn() }
      makeFullScreen(element)
      expect(element.webkitRequestFullscreen).toHaveBeenCalled()
    })

    it('falls back to msRequestFullscreen', () => {
      const element = { msRequestFullscreen: vi.fn() }
      makeFullScreen(element)
      expect(element.msRequestFullscreen).toHaveBeenCalled()
    })

    it('does nothing when no fullscreen API available', () => {
      const element = {}
      expect(() => makeFullScreen(element)).not.toThrow()
    })
  })

  describe('exitFullScreen', () => {
    beforeEach(() => {
      // Clean up any mock properties on document
      delete document.mozCancelFullScreen
      delete document.webkitExitFullscreen
      delete document.msExitFullscreen
    })

    it('calls document.exitFullscreen when available', () => {
      const original = document.exitFullscreen
      document.exitFullscreen = vi.fn()
      exitFullScreen()
      expect(document.exitFullscreen).toHaveBeenCalled()
      document.exitFullscreen = original
    })

    it('falls back to mozCancelFullScreen when exitFullscreen is undefined', () => {
      const originalExit = document.exitFullscreen
      Object.defineProperty(document, 'exitFullscreen', {
        value: undefined,
        configurable: true,
        writable: true,
      })
      document.mozCancelFullScreen = vi.fn()

      exitFullScreen()
      expect(document.mozCancelFullScreen).toHaveBeenCalled()

      delete document.mozCancelFullScreen
      Object.defineProperty(document, 'exitFullscreen', {
        value: originalExit,
        configurable: true,
        writable: true,
      })
    })

    it('falls back to webkitExitFullscreen when moz also undefined', () => {
      const originalExit = document.exitFullscreen
      Object.defineProperty(document, 'exitFullscreen', {
        value: undefined,
        configurable: true,
        writable: true,
      })
      document.webkitExitFullscreen = vi.fn()

      exitFullScreen()
      expect(document.webkitExitFullscreen).toHaveBeenCalled()

      delete document.webkitExitFullscreen
      Object.defineProperty(document, 'exitFullscreen', {
        value: originalExit,
        configurable: true,
        writable: true,
      })
    })

    it('falls back to msExitFullscreen when webkit also undefined', () => {
      const originalExit = document.exitFullscreen
      Object.defineProperty(document, 'exitFullscreen', {
        value: undefined,
        configurable: true,
        writable: true,
      })
      document.msExitFullscreen = vi.fn()

      exitFullScreen()
      expect(document.msExitFullscreen).toHaveBeenCalled()

      delete document.msExitFullscreen
      Object.defineProperty(document, 'exitFullscreen', {
        value: originalExit,
        configurable: true,
        writable: true,
      })
    })

    it('does nothing when no fullscreen exit API is available', () => {
      const originalExit = document.exitFullscreen
      Object.defineProperty(document, 'exitFullscreen', {
        value: undefined,
        configurable: true,
        writable: true,
      })

      expect(() => exitFullScreen()).not.toThrow()

      Object.defineProperty(document, 'exitFullscreen', {
        value: originalExit,
        configurable: true,
        writable: true,
      })
    })
  })
})

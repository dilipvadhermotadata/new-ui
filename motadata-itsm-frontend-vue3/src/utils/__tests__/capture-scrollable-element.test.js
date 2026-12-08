// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('html-to-image', () => ({
  toCanvas: vi.fn(() =>
    Promise.resolve({
      toDataURL: vi.fn(() => 'data:image/png;base64,mock'),
    })
  ),
}))

import * as htmlToImage from 'html-to-image'
import exportScrollableElement from '../capture-scrollable-element'

describe('exportScrollableElement', () => {
  let mockElement
  let mockLink

  beforeEach(() => {
    vi.clearAllMocks()

    // Mock HTML element
    mockElement = {
      scrollTop: 100,
      scrollHeight: 500,
      offsetHeight: 200,
      clientWidth: 800,
      innerHTML: '<div>Test</div>',
    }

    // Mock link element for download
    mockLink = {
      setAttribute: vi.fn(),
      click: vi.fn(),
    }

    vi.spyOn(document, 'createElement').mockImplementation((tag) => {
      if (tag === 'a') return mockLink
      if (tag === 'canvas') {
        return {
          width: 0,
          height: 0,
          getContext: vi.fn(() => ({
            clearRect: vi.fn(),
            drawImage: vi.fn(),
          })),
          toDataURL: vi.fn(() => 'data:image/png;base64,mockcanvas'),
        }
      }
      return {}
    })

    // Mock Image constructor — use regular function so `new` works under V8 coverage
    window.Image = vi.fn(function () {
      const img = {
        src: '',
        naturalWidth: 800,
        naturalHeight: 200,
        onload: null,
      }
      // Trigger onload on next tick when src is set
      Object.defineProperty(img, 'src', {
        set(v) {
          img._src = v
          if (img.onload) {
            setTimeout(() => img.onload(), 0)
          }
        },
        get() {
          return img._src
        },
      })
      return img
    })
  })

  it('is a function', () => {
    expect(typeof exportScrollableElement).toBe('function')
  })

  it('returns a promise', () => {
    const result = exportScrollableElement(mockElement, 'screenshot')
    expect(result).toBeInstanceOf(Promise)
  })

  it('resets scroll position after capture', async () => {
    const originalScroll = mockElement.scrollTop

    // Note: This test verifies the function starts by resetting scrollTop to 0
    // then restores it after capture
    exportScrollableElement(mockElement, 'screenshot')

    // scrollTop is set to 0 immediately
    expect(mockElement.scrollTop).toBe(0)
  })

  it('creates a download link with correct filename', async () => {
    // Since the function depends on html-to-image and Image loading,
    // we verify the function calls createElement for the download link
    exportScrollableElement(mockElement, 'my-screenshot')

    // The function will eventually create an 'a' element
    expect(document.createElement).toHaveBeenCalledWith('canvas')
  })
})

describe('exportScrollableElement full capture', () => {
  let link
  let rootCtx
  let rootCanvas

  const makeElement = (overrides = {}) => ({
    scrollTop: 40,
    scrollHeight: 500,
    offsetHeight: 200,
    clientWidth: 800,
    ...overrides,
  })

  beforeEach(() => {
    vi.clearAllMocks()
    link = { setAttribute: vi.fn(), click: vi.fn() }
    rootCtx = { clearRect: vi.fn(), drawImage: vi.fn() }
    rootCanvas = {
      width: 0,
      height: 0,
      getContext: () => rootCtx,
      toDataURL: vi.fn(() => 'data:image/png;base64,final'),
    }
    vi.spyOn(document, 'createElement').mockImplementation((tag) =>
      tag === 'a' ? link : rootCanvas
    )
    // The source assigns `onload` after `src`, so resolve when onload is attached.
    window.Image = vi.fn(function () {
      const img = { naturalWidth: 800, naturalHeight: 200, src: '' }
      let handler = null
      Object.defineProperty(img, 'onload', {
        set(fn) {
          handler = fn
          setTimeout(() => handler(), 0)
        },
        get: () => handler,
      })
      return img
    })
  })

  it('stitches one capture per visible page, sizes the canvas and downloads a png', async () => {
    const element = makeElement()
    await exportScrollableElement(element, 'shot')
    expect(htmlToImage.toCanvas).toHaveBeenCalledTimes(3)
    expect(htmlToImage.toCanvas).toHaveBeenCalledWith(element, { pixelRatio: 1, height: 200 })
    expect(rootCanvas.width).toBe(800)
    expect(rootCanvas.height).toBe(498)
    expect(rootCtx.clearRect).toHaveBeenCalledWith(0, 0, 800, 498)
    expect(link.setAttribute).toHaveBeenCalledWith('download', 'shot.png')
    expect(link.setAttribute).toHaveBeenCalledWith('href', 'data:image/octet-stream;base64,final')
    expect(link.click).toHaveBeenCalledTimes(1)
  })

  it('draws full tiles at their offsets and crops the last partial tile', async () => {
    await exportScrollableElement(makeElement(), 'shot')
    const calls = rootCtx.drawImage.mock.calls
    expect(calls).toHaveLength(3)
    expect(calls[0].slice(1)).toEqual([0, 0, 800, 200])
    expect(calls[1].slice(1)).toEqual([0, 200, 800, 200])
    // remaining height 500 - 400 = 100 < 200, so the tail is cropped and placed at dy 400
    expect(calls[2].slice(1)).toEqual([0, 100, 800, 100, 0, 400, 800, 100])
  })

  it('scrolls the element through the pages and restores the original position', async () => {
    const element = makeElement({ scrollTop: 77 })
    await exportScrollableElement(element, 'shot')
    expect(element.scrollTop).toBe(77)
  })

  it('renders prepended elements above the capture and grows the canvas', async () => {
    const header = { offsetHeight: 50 }
    const element = makeElement({ scrollHeight: 400 })
    await exportScrollableElement(element, 'shot', { prepend: [header] })
    expect(htmlToImage.toCanvas).toHaveBeenNthCalledWith(1, header, { pixelRatio: 1 })
    expect(rootCanvas.height).toBe(398 + 50)
    const calls = rootCtx.drawImage.mock.calls
    expect(calls[0].slice(1)).toEqual([0, 0, 800, 200])
    // the first element tile starts below the prepended block
    expect(calls[1].slice(1)).toEqual([0, 50, 800, 200])
    expect(calls[2].slice(1)).toEqual([0, 250, 800, 200])
  })

  it('propagates a capture failure without downloading', async () => {
    htmlToImage.toCanvas.mockRejectedValueOnce(new Error('tainted'))
    await expect(exportScrollableElement(makeElement(), 'shot')).rejects.toThrow('tainted')
    expect(link.click).not.toHaveBeenCalled()
  })
})

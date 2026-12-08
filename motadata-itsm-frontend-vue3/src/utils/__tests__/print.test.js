// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import { printElement } from '../print'

describe('printElement', () => {
  let mockIframe
  let mockFrameDoc
  let mockHtmlElement

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()

    // Mock the iframe contentWindow document
    mockFrameDoc = {
      document: {
        open: vi.fn(),
        write: vi.fn(),
        close: vi.fn(),
      },
    }

    // Mock iframe element
    mockIframe = {
      name: '',
      style: {},
      onload: null,
      contentWindow: mockFrameDoc,
      remove: vi.fn(),
    }

    // Mock the HTML element to print
    mockHtmlElement = {
      innerHTML: '<p>Test content</p>',
    }

    // Mock document.createElement to return our mock iframe
    vi.spyOn(document, 'createElement').mockReturnValue(mockIframe)
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => {
      // Defer onload trigger — source sets onload AFTER appendChild
      // Use queueMicrotask so it fires after the synchronous code completes
      queueMicrotask(() => {
        if (mockIframe.onload) {
          mockIframe.onload()
        }
      })
    })

    // Mock document.querySelectorAll
    vi.spyOn(document, 'querySelectorAll').mockImplementation((selector) => {
      if (selector === 'style') {
        return [
          {
            cloneNode: vi.fn(() => ({ outerHTML: '<style>.test{}</style>' })),
          },
        ]
      }
      if (selector === 'link[rel=stylesheet]') {
        return [{ rel: 'stylesheet', href: '/styles.css' }]
      }
      if (selector === 'title') {
        return { textContent: 'Test' }
      }
      return []
    })

    // Mock document.querySelector for title
    vi.spyOn(document, 'querySelector').mockReturnValue({
      textContent: 'Original Title',
    })

    // Mock window.frames
    window.frames = {
      'print-frame': {
        focus: vi.fn(),
        print: vi.fn(),
      },
    }
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('creates an iframe element', () => {
    printElement(mockHtmlElement)
    expect(document.createElement).toHaveBeenCalledWith('iframe')
  })

  it('sets iframe name to print-frame', () => {
    printElement(mockHtmlElement)
    expect(mockIframe.name).toBe('print-frame')
  })

  it('positions iframe off-screen', () => {
    printElement(mockHtmlElement)
    expect(mockIframe.style.position).toBe('fixed')
    expect(mockIframe.style.left).toBe('-9999px')
  })

  it('appends iframe to document body', () => {
    printElement(mockHtmlElement)
    expect(document.body.appendChild).toHaveBeenCalledWith(mockIframe)
  })

  it('writes HTML content to iframe document', () => {
    printElement(mockHtmlElement)

    // Trigger the onload and setTimeout
    vi.runAllTimers()

    expect(mockFrameDoc.document.open).toHaveBeenCalled()
    expect(mockFrameDoc.document.write).toHaveBeenCalled()
    expect(mockFrameDoc.document.close).toHaveBeenCalled()
  })

  it('writes the element innerHTML to iframe', () => {
    printElement(mockHtmlElement)

    const writeArgs = mockFrameDoc.document.write.mock.calls.map(
      (call) => call[0]
    )
    const fullContent = writeArgs.join('')
    expect(fullContent).toContain('<p>Test content</p>')
  })

  it('returns a Promise', () => {
    const result = printElement(mockHtmlElement)
    expect(result).toBeInstanceOf(Promise)
  })

  it('resolves iframe when getWindow is true', async () => {
    const promise = printElement(mockHtmlElement, true)
    // Flush microtasks (deferred onload trigger from appendChild mock)
    await Promise.resolve()
    await Promise.resolve()
    // Run setTimeout(0) inside onload handler
    vi.runAllTimers()
    const result = await promise
    expect(result).toBe(mockIframe)
  })

  it('sets document title when title parameter is provided', () => {
    const titleElement = { textContent: '' }
    document.querySelector.mockReturnValue(titleElement)

    printElement(mockHtmlElement, false, undefined, 'Print Title')
    expect(titleElement.textContent).toBe('Print Title')
  })

  it('copies style elements to print frame', () => {
    printElement(mockHtmlElement)

    const writeArgs = mockFrameDoc.document.write.mock.calls.map(
      (call) => call[0]
    )
    const fullContent = writeArgs.join('')
    expect(fullContent).toContain('<style')
  })

  it('adds print page CSS', () => {
    printElement(mockHtmlElement)

    const writeArgs = mockFrameDoc.document.write.mock.calls.map(
      (call) => call[0]
    )
    const fullContent = writeArgs.join('')
    expect(fullContent).toContain('@page')
  })

  it('calls w.close() when w is provided and getWindow is false', async () => {
    const mockW = { close: vi.fn() }
    printElement(mockHtmlElement, false, mockW)

    // Fire deferred onload via queueMicrotask, then the setTimeout(0) inside it
    await Promise.resolve()
    await Promise.resolve()
    vi.runAllTimers()
    // Allow the resolved promise to propagate
    await Promise.resolve()

    expect(mockW.close).toHaveBeenCalled()
  })

  it('does not set title when title is not provided', () => {
    const titleElement = { textContent: 'Original' }
    document.querySelector.mockReturnValue(titleElement)

    printElement(mockHtmlElement)
    // title should remain unchanged since no title arg
    expect(titleElement.textContent).toBe('Original')
  })

  it('prints and removes iframe when getWindow is false', async () => {
    printElement(mockHtmlElement, false)

    await Promise.resolve()
    await Promise.resolve()
    vi.runAllTimers()
    await Promise.resolve()

    expect(window.frames['print-frame'].focus).toHaveBeenCalled()
    expect(window.frames['print-frame'].print).toHaveBeenCalled()
    expect(mockIframe.remove).toHaveBeenCalled()
  })
})

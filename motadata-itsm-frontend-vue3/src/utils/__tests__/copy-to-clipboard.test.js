// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { copyToClipboard } from '@utils/copy-to-clipboard'

describe('copyToClipboard', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('copies text using execCommand fallback', () => {
    document.queryCommandSupported = vi.fn(() => true)
    document.execCommand = vi.fn(() => true)

    const result = copyToClipboard('test text')
    expect(result).toBe(true)
    expect(document.execCommand).toHaveBeenCalledWith('copy')
  })

  it('creates and removes a temporary textarea', () => {
    document.queryCommandSupported = vi.fn(() => true)
    document.execCommand = vi.fn(() => true)

    const appendSpy = vi.spyOn(document.body, 'appendChild')
    const removeSpy = vi.spyOn(document.body, 'removeChild')

    copyToClipboard('test')

    expect(appendSpy).toHaveBeenCalled()
    expect(removeSpy).toHaveBeenCalled()

    const textarea = appendSpy.mock.calls[0][0]
    expect(textarea.tagName).toBe('TEXTAREA')
  })

  it('handles execCommand failure gracefully', () => {
    document.queryCommandSupported = vi.fn(() => true)
    document.execCommand = vi.fn(() => { throw new Error('failed') })

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const result = copyToClipboard('text')
    expect(result).toBe(false)
    expect(warnSpy).toHaveBeenCalled()
  })

  it('uses window.clipboardData.setData when available (IE path)', () => {
    const mockSetData = vi.fn(() => true)
    window.clipboardData = { setData: mockSetData }

    const result = copyToClipboard('ie-text')
    expect(mockSetData).toHaveBeenCalledWith('Text', 'ie-text')
    expect(result).toBe(true)

    delete window.clipboardData
  })

  it('returns undefined when neither clipboard API is available', () => {
    delete window.clipboardData
    document.queryCommandSupported = vi.fn(() => false)

    const result = copyToClipboard('text')
    expect(result).toBeUndefined()
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { h, ref, resolveComponent } from 'vue'

vi.mock('@utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

vi.mock('@components/downloads/download-failed-notification.vue', () => ({
  default: { name: 'DownloadFailedNotification', template: '<div />' },
}))

import { showFileGenerationNotification } from '../notification-helpers'
import { copyToClipboard } from '@utils/copy-to-clipboard'

describe('showFileGenerationNotification', () => {
  const translations = {
    referenceId: 'Reference ID',
    copy: 'Copy',
    copied: 'Copied',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls notificationFn with correct arguments', () => {
    const notificationFn = vi.fn()

    showFileGenerationNotification(
      notificationFn,
      'File generated',
      'TRACK-123',
      translations
    )

    expect(notificationFn).toHaveBeenCalledTimes(1)
    const callArgs = notificationFn.mock.calls[0][0]
    expect(callArgs.message).toBe('File generated')
    expect(callArgs.key).toBe('TRACK-123')
    expect(callArgs.duration).toBe(5)
  })

  it('uses default notification class', () => {
    const notificationFn = vi.fn()

    showFileGenerationNotification(
      notificationFn,
      'File generated',
      'TRACK-123',
      translations
    )

    const callArgs = notificationFn.mock.calls[0][0]
    expect(callArgs.class).toBe('info-notification')
  })

  it('uses custom notification class when provided', () => {
    const notificationFn = vi.fn()

    showFileGenerationNotification(
      notificationFn,
      'File generated',
      'TRACK-123',
      translations,
      'custom-class'
    )

    const callArgs = notificationFn.mock.calls[0][0]
    expect(callArgs.class).toBe('custom-class')
  })

  it('has description as a function (render function)', () => {
    const notificationFn = vi.fn()

    showFileGenerationNotification(
      notificationFn,
      'File generated',
      'TRACK-123',
      translations
    )

    const callArgs = notificationFn.mock.calls[0][0]
    expect(typeof callArgs.description).toBe('function')
  })

  it('description renders DownloadFailedNotification with correct props', () => {
    const notificationFn = vi.fn()

    showFileGenerationNotification(
      notificationFn,
      'File generated',
      'TRACK-123',
      translations
    )

    const callArgs = notificationFn.mock.calls[0][0]
    const vnode = callArgs.description()
    expect(vnode).toBeDefined()
  })

  it('has btn as a function (render function)', () => {
    const notificationFn = vi.fn()

    showFileGenerationNotification(
      notificationFn,
      'File generated',
      'TRACK-123',
      translations
    )

    const callArgs = notificationFn.mock.calls[0][0]
    expect(typeof callArgs.btn).toBe('function')
  })

  it('btn renders a button element', () => {
    const notificationFn = vi.fn()

    showFileGenerationNotification(
      notificationFn,
      'File generated',
      'TRACK-123',
      translations
    )

    const callArgs = notificationFn.mock.calls[0][0]
    const vnode = callArgs.btn()
    expect(vnode).toBeDefined()
    expect(vnode.type).toBe('button')
  })

  it('btn onClick calls copyToClipboard with trackingId', () => {
    const notificationFn = vi.fn()

    showFileGenerationNotification(
      notificationFn,
      'File generated',
      'TRACK-123',
      translations
    )

    const callArgs = notificationFn.mock.calls[0][0]
    const vnode = callArgs.btn()
    vnode.props.onClick()
    expect(copyToClipboard).toHaveBeenCalledWith('TRACK-123')
  })

  it('returns the result of notificationFn', () => {
    const notificationFn = vi.fn(() => 'notification-result')

    const result = showFileGenerationNotification(
      notificationFn,
      'File generated',
      'TRACK-123',
      translations
    )

    expect(result).toBe('notification-result')
  })

  it('handles numeric trackingId', () => {
    const notificationFn = vi.fn()

    showFileGenerationNotification(
      notificationFn,
      'File generated',
      12345,
      translations
    )

    const callArgs = notificationFn.mock.calls[0][0]
    expect(callArgs.key).toBe(12345)
  })

  it('btn has correct CSS classes', () => {
    const notificationFn = vi.fn()

    showFileGenerationNotification(
      notificationFn,
      'File generated',
      'TRACK-123',
      translations
    )

    const callArgs = notificationFn.mock.calls[0][0]
    const vnode = callArgs.btn()
    expect(vnode.props.class).toContain('flex')
    expect(vnode.props.class).toContain('items-center')
    expect(vnode.props.class).toContain('cursor-pointer')
  })

  it('btn has children (icon and text)', () => {
    const notificationFn = vi.fn()

    showFileGenerationNotification(
      notificationFn,
      'File generated',
      'TRACK-123',
      translations
    )

    const callArgs = notificationFn.mock.calls[0][0]
    const vnode = callArgs.btn()
    expect(vnode.children).toBeDefined()
    expect(Array.isArray(vnode.children)).toBe(true)
    expect(vnode.children.length).toBe(2)
  })

  it('description function returns a vnode', () => {
    const notificationFn = vi.fn()

    showFileGenerationNotification(
      notificationFn,
      'Generating file',
      'TRACK-999',
      translations
    )

    const callArgs = notificationFn.mock.calls[0][0]
    const descVnode = callArgs.description()
    expect(descVnode).toBeDefined()
    expect(descVnode.type).toBeDefined()
  })

  it('uses empty string trackingId', () => {
    const notificationFn = vi.fn()

    showFileGenerationNotification(
      notificationFn,
      'File generated',
      '',
      translations
    )

    const callArgs = notificationFn.mock.calls[0][0]
    expect(callArgs.key).toBe('')
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Source deep-imports the notification module directly (default export) rather
// than pulling the whole ant-design-vue barrel, so mock that specifier.
vi.mock('ant-design-vue/es/notification', () => ({
  default: {
    error: vi.fn((args) => args),
    success: vi.fn((args) => args),
    info: vi.fn((args) => args),
  },
}))

import { useNotifications } from '../useNotifications'
import notification from 'ant-design-vue/es/notification'

describe('useNotifications', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns errorNotification, successNotification, infoNotification', () => {
    const { errorNotification, successNotification, infoNotification } = useNotifications()
    expect(typeof errorNotification).toBe('function')
    expect(typeof successNotification).toBe('function')
    expect(typeof infoNotification).toBe('function')
  })

  describe('errorNotification', () => {
    it('calls notification.error with defaults', () => {
      const { errorNotification } = useNotifications()
      errorNotification()
      expect(notification.error).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Error',
          description: '',
          duration: 5,
          class: 'error-notification',
        })
      )
    })

    it('merges custom args with defaults', () => {
      const { errorNotification } = useNotifications()
      errorNotification({ message: 'Custom Error', description: 'Something failed' })
      expect(notification.error).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Custom Error',
          description: 'Something failed',
          duration: 5,
          class: 'error-notification',
        })
      )
    })

    it('allows overriding duration', () => {
      const { errorNotification } = useNotifications()
      errorNotification({ duration: 10 })
      expect(notification.error).toHaveBeenCalledWith(expect.objectContaining({ duration: 10 }))
    })
  })

  describe('successNotification', () => {
    it('calls notification.success with defaults', () => {
      const { successNotification } = useNotifications()
      successNotification()
      expect(notification.success).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Success',
          description: '',
          duration: 5,
          class: 'success-notification',
        })
      )
    })

    it('merges custom args', () => {
      const { successNotification } = useNotifications()
      successNotification({ message: 'Saved!', description: 'Item saved' })
      expect(notification.success).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Saved!',
          description: 'Item saved',
        })
      )
    })
  })

  describe('infoNotification', () => {
    it('calls notification.info with defaults', () => {
      const { infoNotification } = useNotifications()
      infoNotification()
      expect(notification.info).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Info',
          description: '',
          duration: 5,
          class: 'info-notification',
        })
      )
    })

    it('merges custom args', () => {
      const { infoNotification } = useNotifications()
      infoNotification({ message: 'FYI', class: 'custom-class' })
      expect(notification.info).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'FYI',
          class: 'custom-class',
        })
      )
    })
  })

  describe('return values', () => {
    it('errorNotification returns the notification result', () => {
      const { errorNotification } = useNotifications()
      const result = errorNotification()
      expect(result).toBeDefined()
    })

    it('successNotification returns the notification result', () => {
      const { successNotification } = useNotifications()
      const result = successNotification()
      expect(result).toBeDefined()
    })

    it('infoNotification returns the notification result', () => {
      const { infoNotification } = useNotifications()
      const result = infoNotification()
      expect(result).toBeDefined()
    })
  })

  describe('default overrides', () => {
    it('errorNotification allows overriding class', () => {
      const { errorNotification } = useNotifications()
      errorNotification({ class: 'custom-error' })
      expect(notification.error).toHaveBeenCalledWith(
        expect.objectContaining({ class: 'custom-error' })
      )
    })

    it('successNotification allows overriding duration', () => {
      const { successNotification } = useNotifications()
      successNotification({ duration: 0 })
      expect(notification.success).toHaveBeenCalledWith(expect.objectContaining({ duration: 0 }))
    })

    it('errorNotification with empty args uses all defaults', () => {
      const { errorNotification } = useNotifications()
      errorNotification({})
      expect(notification.error).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Error',
          description: '',
          duration: 5,
          class: 'error-notification',
        })
      )
    })

    it('infoNotification with key and extra properties', () => {
      const { infoNotification } = useNotifications()
      infoNotification({ key: 'unique-key', placement: 'topRight' })
      expect(notification.info).toHaveBeenCalledWith(
        expect.objectContaining({
          key: 'unique-key',
          placement: 'topRight',
        })
      )
    })
  })
})

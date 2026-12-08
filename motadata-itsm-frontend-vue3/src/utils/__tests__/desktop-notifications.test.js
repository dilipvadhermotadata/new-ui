import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock browser Notification API
const mockNotificationInstance = {
  addEventListener: vi.fn(),
  close: vi.fn(),
}
const MockNotification = vi.fn(function () { return mockNotificationInstance })
MockNotification.requestPermission = vi.fn()

// Mock Audio
const mockAudioInstance = { play: vi.fn() }
vi.stubGlobal('Audio', vi.fn(function () { return mockAudioInstance }))
vi.stubGlobal('Notification', MockNotification)

import {
  getNotificationPermission,
  showDesktopNotification,
} from '../desktop-notifications'

describe('desktop-notifications', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getNotificationPermission', () => {
    it('resolves when permission is granted', async () => {
      MockNotification.requestPermission.mockResolvedValue('granted')
      await expect(getNotificationPermission()).resolves.toBeUndefined()
      expect(MockNotification.requestPermission).toHaveBeenCalled()
    })

    it('rejects when permission is denied', async () => {
      MockNotification.requestPermission.mockResolvedValue('denied')
      await expect(getNotificationPermission()).rejects.toThrow(
        'Permission Denied'
      )
    })

    it('rejects when permission is default (dismissed)', async () => {
      MockNotification.requestPermission.mockResolvedValue('default')
      await expect(getNotificationPermission()).rejects.toThrow(
        'Permission Denied'
      )
    })

    it('rejects when requestPermission throws', async () => {
      const error = new Error('Browser error')
      MockNotification.requestPermission.mockRejectedValue(error)
      await expect(getNotificationPermission()).rejects.toThrow('Browser error')
    })
  })

  describe('showDesktopNotification', () => {
    it('creates a notification with title and description', async () => {
      MockNotification.requestPermission.mockResolvedValue('granted')
      const clickHandler = vi.fn()

      showDesktopNotification('Test Title', 'Test Description', clickHandler)

      // Wait for promise to resolve
      await vi.waitFor(() => {
        expect(MockNotification).toHaveBeenCalledWith('Test Title', {
          body: 'Test Description',
          icon: '/images/motadata-notification.png',
        })
      })
    })

    it('registers a click handler on the notification', async () => {
      MockNotification.requestPermission.mockResolvedValue('granted')
      const clickHandler = vi.fn()

      showDesktopNotification('Title', 'Desc', clickHandler)

      await vi.waitFor(() => {
        expect(mockNotificationInstance.addEventListener).toHaveBeenCalledWith(
          'click',
          expect.any(Function)
        )
      })
    })

    it('calls clickHandler and closes notification on click', async () => {
      MockNotification.requestPermission.mockResolvedValue('granted')
      const clickHandler = vi.fn()

      showDesktopNotification('Title', 'Desc', clickHandler)

      await vi.waitFor(() => {
        expect(mockNotificationInstance.addEventListener).toHaveBeenCalled()
      })

      // Get the click callback and invoke it
      const clickCallback =
        mockNotificationInstance.addEventListener.mock.calls[0][1]
      clickCallback()

      expect(clickHandler).toHaveBeenCalled()
      expect(mockNotificationInstance.close).toHaveBeenCalled()
    })

    it('plays audio on notification', async () => {
      MockNotification.requestPermission.mockResolvedValue('granted')
      const clickHandler = vi.fn()

      showDesktopNotification('Title', 'Desc', clickHandler)

      await vi.waitFor(() => {
        expect(mockAudioInstance.play).toHaveBeenCalled()
      })
    })
  })
})

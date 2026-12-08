import { describe, it, expect, vi } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    post: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({ id: 1 }),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@data/notification', () => ({
  transformNotification: (d) => ({ ...d, transformed: true }),
  transformNotificationForServer: (d) => d,
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: () => false,
}))

import {
  getNotificationsApi,
  removeNotificationsApi,
  markAsReadNotificationsApi,
  markAllAsReadNotificationsApi,
  getNotificationCountApi,
  clearAllNotificationsApi,
  getSupportedNotificationsApi,
} from '../notification-support-api'
import api from '@api'

describe('notification-support-api', () => {
  it('getNotificationsApi calls api.get', async () => {
    const result = await getNotificationsApi(25, 0)
    expect(api.get).toHaveBeenCalled()
  })

  it('removeNotificationsApi calls api.delete', async () => {
    await removeNotificationsApi({ id: 1 })
    expect(api.delete).toHaveBeenCalled()
  })

  it('markAsReadNotificationsApi calls api.patch', async () => {
    await markAsReadNotificationsApi({ id: 1, read: true })
    expect(api.patch).toHaveBeenCalled()
  })

  it('markAllAsReadNotificationsApi calls api.post', async () => {
    await markAllAsReadNotificationsApi()
    expect(api.post).toHaveBeenCalled()
  })

  it('getNotificationCountApi calls api.get', async () => {
    await getNotificationCountApi()
    expect(api.get).toHaveBeenCalled()
  })

  it('clearAllNotificationsApi calls api.delete', async () => {
    await clearAllNotificationsApi()
    expect(api.delete).toHaveBeenCalled()
  })

  it('getSupportedNotificationsApi calls api.get', async () => {
    await getSupportedNotificationsApi()
    expect(api.get).toHaveBeenCalled()
  })

  it('getNotificationsApi sends no read filter for the All section', async () => {
    await getNotificationsApi(20, 40)
    const { params } = api.get.mock.lastCall[1]
    expect(params).toEqual({ size: 20, offset: 40, drawer: true, read: undefined })
  })

  it('getNotificationsApi filters read=false for the Unread section', async () => {
    await getNotificationsApi(20, 15, false)
    const { params } = api.get.mock.lastCall[1]
    expect(params).toEqual({ size: 20, offset: 15, drawer: true, read: false })
  })
})

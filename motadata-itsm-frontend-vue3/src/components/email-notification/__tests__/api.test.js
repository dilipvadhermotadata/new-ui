import { describe, it, expect, vi } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    post: vi.fn().mockResolvedValue({ id: 1 }),
  },
}))

vi.mock('@/data/email-notification', () => ({
  transformEmailNotification: (d) => ({ ...d, transformed: true }),
  transformEmailNotificationForServer: (d) => d,
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

import { getNotificationApi, createNotificationApi } from '../api'
import api from '@/api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('email-notification/api', () => {
  it('getNotificationApi calls api.get and returns items', async () => {
    api.get.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getNotificationApi('request', 1, 25, 0)
    expect(api.get).toHaveBeenCalled()
    expect(result.items[0].transformed).toBe(true)
    expect(result.total).toBe(1)
  })

  it('createNotificationApi calls api.post', async () => {
    await createNotificationApi('request', 1, { subject: 'test' })
    expect(api.post).toHaveBeenCalled()
  })
})

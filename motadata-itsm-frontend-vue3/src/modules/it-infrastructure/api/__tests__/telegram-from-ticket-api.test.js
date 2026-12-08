import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

vi.mock('@data/telegram-from-ticket', () => ({
  transformTelegramFromTicket: (d) => d,
  transformTelegramFromTicketForServer: (d) => d,
}))

import api from '@api'
import {
  getTelegramFromTicketApi,
  updateTelegramFromTicketApi,
  getTelegramFromTicketAppInstallLinkApi,
} from '../telegram-from-ticket-api.js'

describe('telegram-from-ticket-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockResolvedValue({})
    api.patch.mockResolvedValue({})
  })

  it('getTelegramFromTicketApi calls GET /telegram/request/config', async () => {
    await getTelegramFromTicketApi()
    expect(api.get).toHaveBeenCalledWith('/telegram/request/config')
  })

  it('updateTelegramFromTicketApi calls PATCH /telegram/request/config', async () => {
    await updateTelegramFromTicketApi({ botToken: 'abc' })
    expect(api.patch).toHaveBeenCalledWith(
      '/telegram/request/config',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('getTelegramFromTicketAppInstallLinkApi calls GET /public/telegram/request/install', async () => {
    await getTelegramFromTicketAppInstallLinkApi()
    expect(api.get).toHaveBeenCalledWith('/public/telegram/request/install')
  })
})

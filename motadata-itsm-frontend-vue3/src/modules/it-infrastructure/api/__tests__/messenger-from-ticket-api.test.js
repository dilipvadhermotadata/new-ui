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

vi.mock('@data/messenger-from-ticket', () => ({
  transformMessengerFromTicket: (d) => d,
  transformMessengerFromTicketForServer: (d) => d,
}))

import api from '@api'
import {
  getMessengerFromTicketApi,
  updateMessengerFromTicketApi,
} from '../messenger-from-ticket-api.js'

describe('messenger-from-ticket-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockResolvedValue({})
    api.patch.mockResolvedValue({})
  })

  it('getMessengerFromTicketApi calls GET /messenger/request/config', async () => {
    await getMessengerFromTicketApi()
    expect(api.get).toHaveBeenCalledWith('/messenger/request/config')
  })

  it('updateMessengerFromTicketApi calls PATCH /messenger/request/config', async () => {
    await updateMessengerFromTicketApi({ enabled: true })
    expect(api.patch).toHaveBeenCalledWith(
      '/messenger/request/config',
      expect.any(Object),
      expect.any(Object)
    )
  })
})

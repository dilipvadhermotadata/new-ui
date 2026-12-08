import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
  getDecryptedPassword: vi.fn((val) => val ? val.replace('enc_', '') : val),
}))

import { transformTelegramFromTicket, transformTelegramFromTicketForServer } from '@data/telegram-from-ticket'

describe('telegram-from-ticket.js', () => {
  describe('transformTelegramFromTicket', () => {
    it('decrypts clientId and inverts disabled', () => {
      const result = transformTelegramFromTicket({ id: 1, clientId: 'enc_token', disabled: false })
      expect(result).toEqual({ id: 1, clientId: 'token', enabled: true })
    })

    it('sets clientId to undefined when falsy', () => {
      expect(transformTelegramFromTicket({ id: 1, clientId: null }).clientId).toBeUndefined()
    })
  })

  describe('transformTelegramFromTicketForServer', () => {
    it('encrypts clientId and inverts enabled', () => {
      const result = transformTelegramFromTicketForServer({ clientId: 'token', enabled: true })
      expect(result).toEqual({ clientId: 'enc_token', disabled: false })
    })
  })
})

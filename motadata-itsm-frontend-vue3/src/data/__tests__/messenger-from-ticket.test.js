import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
  getDecryptedPassword: vi.fn((val) => val ? val.replace('enc_', '') : val),
}))

import { transformMessengerFromTicket, transformMessengerFromTicketForServer } from '@data/messenger-from-ticket'

describe('messenger-from-ticket.js', () => {
  describe('transformMessengerFromTicket', () => {
    it('decrypts clientId and inverts disabled', () => {
      const result = transformMessengerFromTicket({ id: 1, clientId: 'enc_secret', disabled: false })
      expect(result).toEqual({ id: 1, clientId: 'secret', enabled: true })
    })

    it('sets clientId to undefined when falsy', () => {
      expect(transformMessengerFromTicket({ id: 1, clientId: null }).clientId).toBeUndefined()
    })
  })

  describe('transformMessengerFromTicketForServer', () => {
    it('encrypts clientId and inverts enabled', () => {
      const result = transformMessengerFromTicketForServer({ clientId: 'secret', enabled: true })
      expect(result).toEqual({ clientId: 'enc_secret', disabled: false })
    })

    it('sets clientId to undefined when falsy', () => {
      expect(transformMessengerFromTicketForServer({ clientId: '' }).clientId).toBeUndefined()
    })
  })
})

import { describe, it, expect, vi } from 'vitest'

vi.unmock('@utils/public-id-codec')

const { encodePublicId } = await import('@utils/public-id-codec')
const { getDecryptedPassword, getEncryptedPassword } = await import('@utils/password')

const fromBase64Url = (token) => token.replace(/-/g, '+').replace(/_/g, '/')

describe('encodePublicId', () => {
  it('produces a url-safe token that decrypts back to the id', () => {
    const token = encodePublicId(1234)
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(getDecryptedPassword(fromBase64Url(token))).toBe('1234')
  })

  it('matches the token the previous regex implementation produced', () => {
    expect(encodePublicId(1234)).toBe('0r0jcx7wXpH6rXDURDCBdA')
  })

  // id 8 is the smallest whose ciphertext contains + / and padding, so it covers
  // both alphabet substitutions instead of only the padding strip.
  it('substitutes + and / and drops padding', () => {
    expect(getEncryptedPassword('8')).toBe('no+dQaXk0jZedBw560zb/g==')
    expect(encodePublicId(8)).toBe('no-dQaXk0jZedBw560zb_g')
  })
})

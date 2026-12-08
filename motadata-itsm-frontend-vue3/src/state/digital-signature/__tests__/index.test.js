import { describe, it, expect, vi } from 'vitest'

vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchProvidersApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => false),
}))

import * as Index from '../index.js'

describe('state/digital-signature/index', () => {
  it('re-exports useDigitalSignatureStore from store module', () => {
    expect(typeof Index.useDigitalSignatureStore).toBe('function')
  })

  it('re-exports useDigitalSignatureComputed from helpers', () => {
    expect(typeof Index.useDigitalSignatureComputed).toBe('function')
  })

  it('re-exports useDigitalSignatureMethods from helpers', () => {
    expect(typeof Index.useDigitalSignatureMethods).toBe('function')
  })
})

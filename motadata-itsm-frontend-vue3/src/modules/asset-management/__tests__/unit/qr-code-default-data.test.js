import { describe, it, expect } from 'vitest'

import { dummyQRCode } from '../../utils/qr-code-default-data'

describe('qr-code-default-data', () => {
  it('exports dummyQRCode as a base64 PNG data URL', () => {
    expect(typeof dummyQRCode).toBe('string')
    expect(dummyQRCode.startsWith('data:image/png;base64,')).toBe(true)
  })

  it('contains valid base64 payload of non-trivial length', () => {
    const payload = dummyQRCode.replace('data:image/png;base64,', '')
    expect(payload.length).toBeGreaterThan(100)
    expect(payload).toMatch(/^[A-Za-z0-9+/]+={0,2}$/)
  })

  it('is a stable constant — same value across imports', async () => {
    const mod = await import('../../utils/qr-code-default-data')
    expect(mod.dummyQRCode).toBe(dummyQRCode)
  })
})

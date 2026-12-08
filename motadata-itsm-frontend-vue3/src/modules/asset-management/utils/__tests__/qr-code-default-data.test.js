import { describe, it, expect } from 'vitest'

import { dummyQRCode } from '../qr-code-default-data'

describe('qr-code-default-data', () => {
  it('exports a string', () => {
    expect(typeof dummyQRCode).toBe('string')
  })

  it('is a base64 png data uri', () => {
    expect(dummyQRCode.startsWith('data:image/png;base64,')).toBe(true)
  })

  it('carries a non-empty base64 payload', () => {
    const payload = dummyQRCode.slice('data:image/png;base64,'.length)
    expect(payload.length).toBeGreaterThan(0)
    expect(payload).toMatch(/^[A-Za-z0-9+/]+={0,2}$/)
  })

  it('decodes to a buffer starting with the PNG magic bytes', () => {
    const payload = dummyQRCode.slice('data:image/png;base64,'.length)
    const bytes = Buffer.from(payload, 'base64')
    expect(Array.from(bytes.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
  })

  it('contains no whitespace that would break an img src', () => {
    expect(dummyQRCode).not.toMatch(/\s/)
  })
})

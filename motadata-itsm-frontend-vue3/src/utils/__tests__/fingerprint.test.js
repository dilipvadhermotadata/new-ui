// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { generateFingerprint } from '@utils/fingerprint'

describe('generateFingerprint', () => {
  beforeEach(() => {
    // Mock canvas APIs for jsdom
    const mockContext = {
      textBaseline: '',
      font: '',
      fillStyle: '',
      fillText: vi.fn(),
    }
    const mockCanvas = {
      getContext: vi.fn((type) => {
        if (type === '2d') return mockContext
        // WebGL context
        return {
          getExtension: vi.fn(() => ({
            UNMASKED_RENDERER_WEBGL: 0x9246,
            UNMASKED_VENDOR_WEBGL: 0x9245,
          })),
          getParameter: vi.fn(() => 'Mock Renderer'),
        }
      }),
      toDataURL: vi.fn(() => 'data:image/png;base64,mock'),
    }
    vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas)
  })

  it('returns a hex string', async () => {
    const fingerprint = await generateFingerprint()
    expect(fingerprint).toMatch(/^[0-9a-f]+$/)
  })

  it('returns consistent results for same environment', async () => {
    const fp1 = await generateFingerprint()
    const fp2 = await generateFingerprint()
    expect(fp1).toBe(fp2)
  })

  it('stores fingerprint on window object', async () => {
    const fingerprint = await generateFingerprint()
    expect(window.fingerprint).toBe(fingerprint)
  })

  it('returns a string with length >= 1', async () => {
    const fingerprint = await generateFingerprint()
    expect(fingerprint.length).toBeGreaterThanOrEqual(1)
  })

  it('handles no-webgl case when getContext returns null', async () => {
    const mockCanvas = {
      getContext: vi.fn(() => null),
      toDataURL: vi.fn(() => 'data:image/png;base64,mock'),
    }
    vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas)

    const fingerprint = await generateFingerprint()
    // Should still return a hex string without throwing
    expect(fingerprint).toMatch(/^[0-9a-f]+$/)
  })

  it('returns padded hex string of length 16', async () => {
    const fingerprint = await generateFingerprint()
    expect(fingerprint.length).toBe(16)
  })
})

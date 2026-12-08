import { describe, it, expect } from 'vitest'
import { LANGUAGE_MAP } from '@utils/language-map'

describe('LANGUAGE_MAP', () => {
  it('exports a LANGUAGE_MAP object', () => {
    expect(LANGUAGE_MAP).toBeDefined()
    expect(typeof LANGUAGE_MAP).toBe('object')
  })

  it('maps en-US to en', () => {
    expect(LANGUAGE_MAP['en-US']).toBe('en')
  })

  it('maps ar-AE to ar', () => {
    expect(LANGUAGE_MAP['ar-AE']).toBe('ar')
  })

  it('maps hi-IN to hi', () => {
    expect(LANGUAGE_MAP['hi-IN']).toBe('hi')
  })

  it('maps es-ES to es', () => {
    expect(LANGUAGE_MAP['es-ES']).toBe('es')
  })

  it('maps fr-CH to fr', () => {
    expect(LANGUAGE_MAP['fr-CH']).toBe('fr')
  })

  it('has all expected locale mappings', () => {
    const expectedKeys = ['en-US', 'gu-GU', 'tl-PH', 'ms-MY', 'th-TH', 'in-ID', 'ar-AE', 'es-ES', 'fr-CH', 'hi-IN', 'pt-PT', 'tr-TR']
    expectedKeys.forEach((key) => {
      expect(LANGUAGE_MAP).toHaveProperty(key)
      expect(typeof LANGUAGE_MAP[key]).toBe('string')
    })
  })

  it('returns undefined for unknown locale', () => {
    expect(LANGUAGE_MAP['xx-XX']).toBeUndefined()
  })
})

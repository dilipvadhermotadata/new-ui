import { describe, it, expect } from 'vitest'
import { BASE_DOC_URL } from '@utils/documentation-links-map'

describe('documentation-links-map', () => {
  it('exports BASE_DOC_URL', () => {
    expect(BASE_DOC_URL).toBeDefined()
    expect(typeof BASE_DOC_URL).toBe('string')
  })

  it('points to motadata docs', () => {
    expect(BASE_DOC_URL).toContain('docs.motadata.com')
  })

  it('includes serviceops-docs path', () => {
    expect(BASE_DOC_URL).toContain('serviceops-docs')
  })

  it('is a valid URL', () => {
    expect(BASE_DOC_URL).toMatch(/^https?:\/\//)
  })
})

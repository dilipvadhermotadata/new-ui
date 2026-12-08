import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import { apiAuthTypeOptions } from '../option-map'

describe('apiAuthTypeOptions', () => {
  it('returns an array of auth type options', () => {
    const options = apiAuthTypeOptions()
    expect(Array.isArray(options)).toBe(true)
    expect(options.length).toBeGreaterThan(0)
  })

  it('includes basic_auth option', () => {
    const options = apiAuthTypeOptions()
    const basicAuth = options.find((o) => o.key === 'basic_auth')
    expect(basicAuth).toBeDefined()
    expect(basicAuth.value).toBe('basic_auth')
  })

  it('includes oauth option', () => {
    const options = apiAuthTypeOptions()
    const oauth = options.find((o) => o.key === 'oauth')
    expect(oauth).toBeDefined()
    expect(oauth.value).toBe('oauth')
  })

  it('includes api_key option', () => {
    const options = apiAuthTypeOptions()
    const apiKey = options.find((o) => o.key === 'api_key')
    expect(apiKey).toBeDefined()
    expect(apiKey.value).toBe('api_key')
  })

  it('each option has text, key, and value', () => {
    const options = apiAuthTypeOptions()
    for (const option of options) {
      expect(option).toHaveProperty('text')
      expect(option).toHaveProperty('key')
      expect(option).toHaveProperty('value')
    }
  })
})

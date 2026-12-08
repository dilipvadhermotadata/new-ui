import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  TransformKeyword: vi.fn((k) => k),
  getKeywordsApi: vi.fn().mockResolvedValue({}),
  getPrintTemplateKeywordsApi: vi.fn().mockResolvedValue({}),
  getServiceCatalogKeywordsApi: vi.fn().mockResolvedValue({}),
  getApiFieldKeywordsApi: vi.fn().mockResolvedValue({}),
  getWebhookKeywordsApi: vi.fn().mockResolvedValue({}),
}))

import { useKeywordComputed, useKeywordMethods } from '../helpers.js'
import { useKeywordStore } from '../keywordStore.js'

describe('Keyword Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useKeywordComputed', () => {
    it('returns a reactive keywords computed ref', () => {
      const { keywords } = useKeywordComputed('request')
      expect(keywords.value).toEqual({})
    })

    it('keywords ref returns empty object when module not loaded', () => {
      const { keywords } = useKeywordComputed('request')
      expect(keywords.value).toEqual({})
    })

    it('keywords ref updates reactively when store changes', () => {
      const store = useKeywordStore()
      const { keywords } = useKeywordComputed('request')
      expect(keywords.value).toEqual({})
      store.$patch({
        keywords: {
          request: { 'Request Fields': [{ keyword: '{#id#}', name: 'ID' }] },
        },
      })
      expect(keywords.value).toHaveProperty('Request Fields')
      expect(keywords.value['Request Fields']).toHaveLength(1)
    })

    it('keywords ref is scoped to the provided module name', () => {
      const store = useKeywordStore()
      const requestKeywords = useKeywordComputed('request')
      const problemKeywords = useKeywordComputed('problem')

      store.$patch({
        keywords: {
          request: { 'Request Fields': [{ keyword: '{#id#}' }] },
          problem: { 'Problem Fields': [{ keyword: '{#pid#}' }] },
        },
      })

      expect(requestKeywords.keywords.value).toHaveProperty('Request Fields')
      expect(requestKeywords.keywords.value).not.toHaveProperty('Problem Fields')
      expect(problemKeywords.keywords.value).toHaveProperty('Problem Fields')
      expect(problemKeywords.keywords.value).not.toHaveProperty('Request Fields')
    })

    it('returns empty object for unknown module even when other modules are loaded', () => {
      const store = useKeywordStore()
      store.$patch({
        keywords: {
          request: { 'Fields': [] },
        },
      })
      const { keywords } = useKeywordComputed('nonexistent')
      expect(keywords.value).toEqual({})
    })
  })

  describe('useKeywordMethods', () => {
    it('exposes fetchKeywords function', () => {
      const methods = useKeywordMethods('request')
      expect(typeof methods.fetchKeywords).toBe('function')
    })

    it('exposes fetchResponseTemplateKeywords function', () => {
      const methods = useKeywordMethods('request')
      expect(typeof methods.fetchResponseTemplateKeywords).toBe('function')
    })

    it('exposes destroyKeywords function', () => {
      const methods = useKeywordMethods('request')
      expect(typeof methods.destroyKeywords).toBe('function')
    })

    it('fetchKeywords calls store.fetch with correct moduleName', async () => {
      const { getKeywordsApi } = await import('../api.js')
      getKeywordsApi.mockResolvedValueOnce({ 'Fields': [] })
      const store = useKeywordStore()
      const { fetchKeywords } = useKeywordMethods('request')
      await fetchKeywords()
      expect(store.keywords).toHaveProperty('request')
    })

    it('fetchKeywords passes additional params to store.fetch', async () => {
      const { getKeywordsApi } = await import('../api.js')
      getKeywordsApi.mockResolvedValueOnce({})
      const { fetchKeywords } = useKeywordMethods('request')
      await fetchKeywords({ extra: 'param' })
      expect(getKeywordsApi).toHaveBeenCalledWith('request', false, { extra: 'param' })
    })

    it('fetchResponseTemplateKeywords calls store with isResponsetemplate true', async () => {
      const { getKeywordsApi } = await import('../api.js')
      getKeywordsApi.mockResolvedValueOnce({})
      const { fetchResponseTemplateKeywords } = useKeywordMethods('request')
      await fetchResponseTemplateKeywords()
      expect(getKeywordsApi).toHaveBeenCalledWith('request', true)
    })

    it('destroyKeywords removes module from store', () => {
      const store = useKeywordStore()
      store.$patch({
        keywords: {
          request: { 'Fields': [] },
        },
      })
      const { destroyKeywords } = useKeywordMethods('request')
      destroyKeywords()
      expect(store.keywords).not.toHaveProperty('request')
    })

    it('methods are module-scoped — different instances target different modules', async () => {
      const { getKeywordsApi } = await import('../api.js')
      getKeywordsApi.mockResolvedValue({})

      const requestMethods = useKeywordMethods('request')
      const problemMethods = useKeywordMethods('problem')
      const store = useKeywordStore()

      await requestMethods.fetchKeywords()
      await problemMethods.fetchKeywords()

      expect(store.keywords).toHaveProperty('request')
      expect(store.keywords).toHaveProperty('problem')
    })
  })
})

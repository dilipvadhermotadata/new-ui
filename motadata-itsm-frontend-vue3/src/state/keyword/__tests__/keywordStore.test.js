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

import { useKeywordStore } from '../keywordStore.js'

describe('useKeywordStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useKeywordStore()
  })

  describe('initial state', () => {
    it('has empty keywords object', () => {
      expect(store.keywords).toEqual({})
    })
  })

  describe('getters', () => {
    it('getKeywordsByModule returns empty object when module not loaded', () => {
      const result = store.getKeywordsByModule('request')
      expect(result).toEqual({})
    })

    it('getKeywordsByModule returns stored keywords for a module', () => {
      store.$patch({
        keywords: {
          request: { 'Request Fields': [{ keyword: '{#id#}', name: 'ID' }] },
        },
      })
      const result = store.getKeywordsByModule('request')
      expect(result).toHaveProperty('Request Fields')
      expect(result['Request Fields']).toHaveLength(1)
    })

    it('getKeywordsByModule returns empty object for unknown module', () => {
      store.$patch({
        keywords: {
          request: { 'Fields': [] },
        },
      })
      const result = store.getKeywordsByModule('nonexistent')
      expect(result).toEqual({})
    })
  })

  describe('actions', () => {
    describe('fetch', () => {
      it('calls getKeywordsApi with moduleName and isResponsetemplate false', async () => {
        const { getKeywordsApi } = await import('../api.js')
        getKeywordsApi.mockResolvedValueOnce({ 'Fields': [] })
        await store.fetch('request')
        expect(getKeywordsApi).toHaveBeenCalledWith('request', false, undefined)
      })

      it('stores keywords under the moduleName key', async () => {
        const { getKeywordsApi } = await import('../api.js')
        const mockData = { 'Request Fields': [{ keyword: '{#id#}', name: 'ID' }] }
        getKeywordsApi.mockResolvedValueOnce(mockData)
        await store.fetch('request')
        expect(store.keywords['request']).toEqual(mockData)
      })

      it('passes params to getKeywordsApi', async () => {
        const { getKeywordsApi } = await import('../api.js')
        getKeywordsApi.mockResolvedValueOnce({})
        await store.fetch('request', { extra: 'param' })
        expect(getKeywordsApi).toHaveBeenCalledWith('request', false, { extra: 'param' })
      })

      it('stores data as frozen object', async () => {
        const { getKeywordsApi } = await import('../api.js')
        getKeywordsApi.mockResolvedValueOnce({ 'Fields': [] })
        await store.fetch('request')
        expect(Object.isFrozen(store.keywords['request'])).toBe(true)
      })

      it('can store keywords for multiple modules independently', async () => {
        const { getKeywordsApi } = await import('../api.js')
        getKeywordsApi.mockResolvedValueOnce({ 'Request Fields': [] })
        await store.fetch('request')
        getKeywordsApi.mockResolvedValueOnce({ 'Problem Fields': [] })
        await store.fetch('problem')
        expect(store.keywords).toHaveProperty('request')
        expect(store.keywords).toHaveProperty('problem')
      })
    })

    describe('fetchResponseTemplateKeywords', () => {
      it('calls getKeywordsApi with isResponsetemplate true', async () => {
        const { getKeywordsApi } = await import('../api.js')
        getKeywordsApi.mockResolvedValueOnce({})
        await store.fetchResponseTemplateKeywords('request')
        expect(getKeywordsApi).toHaveBeenCalledWith('request', true)
      })

      it('stores keywords under the moduleName key', async () => {
        const { getKeywordsApi } = await import('../api.js')
        const mockData = { 'Template Fields': [{ keyword: '{#greeting#}', name: 'Greeting' }] }
        getKeywordsApi.mockResolvedValueOnce(mockData)
        await store.fetchResponseTemplateKeywords('request')
        expect(store.keywords['request']).toEqual(mockData)
      })

      it('stores data as frozen object', async () => {
        const { getKeywordsApi } = await import('../api.js')
        getKeywordsApi.mockResolvedValueOnce({ 'Template Fields': [] })
        await store.fetchResponseTemplateKeywords('request')
        expect(Object.isFrozen(store.keywords['request'])).toBe(true)
      })
    })

    describe('destroy', () => {
      it('removes keywords for a specific module', () => {
        store.$patch({
          keywords: {
            request: { 'Fields': [] },
            problem: { 'Fields': [] },
          },
        })
        store.destroy('request')
        expect(store.keywords).not.toHaveProperty('request')
        expect(store.keywords).toHaveProperty('problem')
      })

      it('does nothing when module is not in keywords', () => {
        store.$patch({ keywords: { request: { 'Fields': [] } } })
        expect(() => store.destroy('nonexistent')).not.toThrow()
        expect(store.keywords).toHaveProperty('request')
      })

      it('does nothing when keywords is empty', () => {
        expect(() => store.destroy('request')).not.toThrow()
        expect(store.keywords).toEqual({})
      })
    })
  })
})

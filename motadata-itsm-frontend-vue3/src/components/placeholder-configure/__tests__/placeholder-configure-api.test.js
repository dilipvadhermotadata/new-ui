import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

import api from '@/api'
import {
  getConfigurableKeywordsApi,
  getKeywordColumnsApi,
  transformAvailableColumn,
} from '../placeholder-configure-api.js'

describe('placeholder-configure-api', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getConfigurableKeywordsApi', () => {
    it('GETs {moduleName}/configurable/keywords and returns data.keywords', async () => {
      api.get.mockResolvedValueOnce({ keywords: [{ keyword: '{#a#}' }] })
      const result = await getConfigurableKeywordsApi('request')
      expect(api.get).toHaveBeenCalledWith('request/configurable/keywords', { params: {} })
      expect(result).toEqual([{ keyword: '{#a#}' }])
    })

    it('forwards additionalParams via params', async () => {
      api.get.mockResolvedValueOnce({ keywords: [] })
      await getConfigurableKeywordsApi('request', { definedPropertyType: 'print_template_type' })
      const [, opts] = api.get.mock.calls[0]
      expect(opts.params).toEqual({ definedPropertyType: 'print_template_type' })
    })

    it('returns the keywords array verbatim from the response', async () => {
      api.get.mockResolvedValueOnce({ keywords: [1, 2, 3] })
      const result = await getConfigurableKeywordsApi('asset')
      expect(result).toEqual([1, 2, 3])
    })
  })

  describe('getKeywordColumnsApi', () => {
    it('POSTs to /configurable/keyword/details with the keyword payload', async () => {
      api.post.mockResolvedValueOnce({ keywords: [] })
      await getKeywordColumnsApi('{#linkedAssetDetails#}')
      expect(api.post).toHaveBeenCalledWith('/configurable/keyword/details', {
        keyword: '{#linkedAssetDetails#}',
      })
    })

    it('transforms each grouped column array via transformAvailableColumn', async () => {
      api.post.mockResolvedValueOnce({
        keywords: [
          {
            displayName: 'Asset ID',
            keyword: 'asset.id',
            fieldType: 'long',
            groupBy: 'asset',
            groupName: 'Asset',
            model: 'asset',
          },
        ],
      })
      const result = await getKeywordColumnsApi('{#assetDetails#}')
      expect(result.keywords[0]).toEqual({
        text: 'Asset ID',
        key: 'asset.id',
        fieldType: 'long',
        groupBy: 'asset',
        groupName: 'Asset',
        model: 'asset',
      })
    })

    it('handles empty server response (each top-level key still maps)', async () => {
      api.post.mockResolvedValueOnce({})
      const result = await getKeywordColumnsApi('{#x#}')
      expect(result).toEqual({})
    })

    it('preserves multiple group keys from response', async () => {
      api.post.mockResolvedValueOnce({
        keywords: [{ displayName: 'A', keyword: 'a' }],
        sections: [{ displayName: 'B', keyword: 'b' }],
      })
      const result = await getKeywordColumnsApi('{#x#}')
      expect(Object.keys(result)).toEqual(['keywords', 'sections'])
    })
  })

  describe('transformAvailableColumn', () => {
    it('renames displayName→text and keyword→key', () => {
      const result = transformAvailableColumn({
        displayName: 'Asset ID',
        keyword: 'asset.id',
        fieldType: 'long',
        groupBy: 'asset',
        groupName: 'Asset',
        model: 'asset',
      })
      expect(result).toEqual({
        text: 'Asset ID',
        key: 'asset.id',
        fieldType: 'long',
        groupBy: 'asset',
        groupName: 'Asset',
        model: 'asset',
      })
    })

    it('passes through undefined fields without crashing', () => {
      const result = transformAvailableColumn({})
      expect(result).toEqual({
        text: undefined,
        key: undefined,
        fieldType: undefined,
        groupBy: undefined,
        groupName: undefined,
        model: undefined,
      })
    })
  })
})

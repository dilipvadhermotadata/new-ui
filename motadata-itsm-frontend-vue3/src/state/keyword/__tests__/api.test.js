import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))
import Api from '@api'

import {
  TransformKeyword,
  getKeywordsApi,
  getPrintTemplateKeywordsApi,
  getServiceCatalogKeywordsApi,
  getApiFieldKeywordsApi,
  getWebhookKeywordsApi,
} from '../api.js'

describe('Keyword API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('TransformKeyword', () => {
    it('maps keyword object to expected shape', () => {
      const input = {
        keyword: '{#request.id#}',
        displayName: 'Request ID',
        groupName: 'Request Fields',
        fieldType: 'text',
      }
      const result = TransformKeyword(input)
      expect(result).toEqual({
        keyword: '{#request.id#}',
        name: 'Request ID',
        group: 'Request Fields',
        customFieldType: 'text',
      })
    })

    it('handles missing optional fields gracefully', () => {
      const input = {
        keyword: '{#test#}',
        displayName: 'Test',
        groupName: 'Group',
        fieldType: undefined,
      }
      const result = TransformKeyword(input)
      expect(result.customFieldType).toBeUndefined()
    })
  })

  describe('getKeywordsApi', () => {
    it('calls GET {moduleName}/keywords', async () => {
      Api.get.mockResolvedValueOnce({
        keywords: [
          { keyword: '{#id#}', displayName: 'ID', groupName: 'Fields', fieldType: 'text' },
        ],
      })
      await getKeywordsApi('request')
      expect(Api.get).toHaveBeenCalledWith('request/keywords', expect.any(Object))
    })

    it('passes isResponsetemplate param', async () => {
      Api.get.mockResolvedValueOnce({ keywords: [] })
      await getKeywordsApi('request', true)
      expect(Api.get).toHaveBeenCalledWith(
        'request/keywords',
        expect.objectContaining({
          params: expect.objectContaining({ isResponsetemplate: true }),
        })
      )
    })

    it('defaults isResponsetemplate to false', async () => {
      Api.get.mockResolvedValueOnce({ keywords: [] })
      await getKeywordsApi('request')
      expect(Api.get).toHaveBeenCalledWith(
        'request/keywords',
        expect.objectContaining({
          params: expect.objectContaining({ isResponsetemplate: false }),
        })
      )
    })

    it('returns keywords grouped by group name', async () => {
      Api.get.mockResolvedValueOnce({
        keywords: [
          { keyword: '{#id#}', displayName: 'ID', groupName: 'Fields', fieldType: 'text' },
          { keyword: '{#name#}', displayName: 'Name', groupName: 'Fields', fieldType: 'text' },
          {
            keyword: '{#status#}',
            displayName: 'Status',
            groupName: 'Status Fields',
            fieldType: 'select',
          },
        ],
      })
      const result = await getKeywordsApi('request')
      expect(result).toHaveProperty('Fields')
      expect(result).toHaveProperty('Status Fields')
      expect(result['Fields']).toHaveLength(2)
      expect(result['Status Fields']).toHaveLength(1)
    })

    it('passes additionalUrlParams to the API call', async () => {
      Api.get.mockResolvedValueOnce({ keywords: [] })
      await getKeywordsApi('request', false, { extra: 'param' })
      expect(Api.get).toHaveBeenCalledWith(
        'request/keywords',
        expect.objectContaining({
          params: expect.objectContaining({ extra: 'param' }),
        })
      )
    })

    it('propagates errors', async () => {
      Api.get.mockRejectedValueOnce(new Error('Network error'))
      await expect(getKeywordsApi('request')).rejects.toThrow('Network error')
    })
  })

  describe('getPrintTemplateKeywordsApi', () => {
    it('calls GET {moduleName}/keywords without assetTypeId', async () => {
      Api.get.mockResolvedValueOnce({ keywords: [] })
      await getPrintTemplateKeywordsApi('request')
      expect(Api.get).toHaveBeenCalledWith('request/keywords', expect.any(Object))
    })

    it('calls GET {moduleName}/{assetTypeId}/keywords when assetTypeId provided', async () => {
      Api.get.mockResolvedValueOnce({ keywords: [] })
      await getPrintTemplateKeywordsApi('asset', false, 42)
      expect(Api.get).toHaveBeenCalledWith('asset/42/keywords', expect.any(Object))
    })

    it('passes isResponsetemplate param', async () => {
      Api.get.mockResolvedValueOnce({ keywords: [] })
      await getPrintTemplateKeywordsApi('request', true)
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          params: expect.objectContaining({ isResponsetemplate: true }),
        })
      )
    })

    it('returns raw API response (no transformation)', async () => {
      const mockResponse = { keywords: [{ keyword: '{#id#}' }] }
      Api.get.mockResolvedValueOnce(mockResponse)
      const result = await getPrintTemplateKeywordsApi('request')
      expect(result).toEqual(mockResponse)
    })
  })

  describe('getServiceCatalogKeywordsApi', () => {
    it('calls GET /service_catalog/{id}/keywords', async () => {
      Api.get.mockResolvedValueOnce({
        keywords: [
          { keyword: '{#id#}', displayName: 'ID', groupName: 'Fields', fieldType: 'text' },
        ],
      })
      await getServiceCatalogKeywordsApi(123)
      expect(Api.get).toHaveBeenCalledWith('/service_catalog/123/keywords', expect.any(Object))
    })

    it('returns keywords grouped in a keywords property', async () => {
      Api.get.mockResolvedValueOnce({
        keywords: [
          {
            keyword: '{#id#}',
            displayName: 'ID',
            groupName: 'Request Fields',
            fieldType: 'text',
            model: null,
          },
        ],
      })
      const result = await getServiceCatalogKeywordsApi(1)
      expect(result).toHaveProperty('keywords')
      expect(result.keywords).toHaveProperty('Request Fields')
    })

    it('passes additionalParams to the API call', async () => {
      Api.get.mockResolvedValueOnce({ keywords: [] })
      await getServiceCatalogKeywordsApi(1, { extra: 'value' })
      expect(Api.get).toHaveBeenCalledWith(
        '/service_catalog/1/keywords',
        expect.objectContaining({
          params: expect.objectContaining({ extra: 'value' }),
        })
      )
    })

    it('propagates errors', async () => {
      Api.get.mockRejectedValueOnce(new Error('Network error'))
      await expect(getServiceCatalogKeywordsApi(1)).rejects.toThrow('Network error')
    })
  })

  describe('getApiFieldKeywordsApi', () => {
    it('calls GET apifield/{moduleName}/keywords', async () => {
      Api.get.mockResolvedValueOnce({
        keywords: [],
        supportedFields: [],
      })
      await getApiFieldKeywordsApi('request')
      expect(Api.get).toHaveBeenCalledWith('apifield/request/keywords', expect.any(Object))
    })

    it('defaults moduleName to request', async () => {
      Api.get.mockResolvedValueOnce({ keywords: [], supportedFields: [] })
      await getApiFieldKeywordsApi()
      expect(Api.get).toHaveBeenCalledWith('apifield/request/keywords', expect.any(Object))
    })

    it('returns keywords grouped and options array', async () => {
      Api.get.mockResolvedValueOnce({
        keywords: [
          { keyword: '{#id#}', displayName: 'ID', groupName: 'Fields', fieldType: 'text' },
        ],
        supportedFields: [{ displayName: 'Request ID', keyword: '{#id#}' }],
      })
      const result = await getApiFieldKeywordsApi('request')
      expect(result).toHaveProperty('keywords')
      expect(result).toHaveProperty('options')
      expect(result.options[0]).toMatchObject({ text: 'Request ID', key: '{#id#}' })
    })

    it('propagates errors', async () => {
      Api.get.mockRejectedValueOnce(new Error('Network error'))
      await expect(getApiFieldKeywordsApi('request')).rejects.toThrow('Network error')
    })
  })

  describe('getWebhookKeywordsApi', () => {
    it('calls GET webHook/{moduleName}/keywords', async () => {
      Api.get.mockResolvedValueOnce({
        keywords: [],
        supportedFields: [],
      })
      await getWebhookKeywordsApi('request')
      expect(Api.get).toHaveBeenCalledWith('webHook/request/keywords', expect.any(Object))
    })

    it('defaults moduleName to request', async () => {
      Api.get.mockResolvedValueOnce({ keywords: [], supportedFields: [] })
      await getWebhookKeywordsApi()
      expect(Api.get).toHaveBeenCalledWith('webHook/request/keywords', expect.any(Object))
    })

    it('returns keywords grouped and options array', async () => {
      Api.get.mockResolvedValueOnce({
        keywords: [
          { keyword: '{#id#}', displayName: 'ID', groupName: 'Fields', fieldType: 'text' },
        ],
        supportedFields: [{ displayName: 'Request ID', keyword: '{#id#}' }],
      })
      const result = await getWebhookKeywordsApi('request')
      expect(result).toHaveProperty('keywords')
      expect(result).toHaveProperty('options')
      expect(result.options[0]).toMatchObject({ text: 'Request ID', key: '{#id#}' })
    })

    it('propagates errors', async () => {
      Api.get.mockRejectedValueOnce(new Error('Network error'))
      await expect(getWebhookKeywordsApi('request')).rejects.toThrow('Network error')
    })
  })
})

describe('getKeywordsApi on the support portal', () => {
  it('calls /cportal/request/keywords', async () => {
    const { isPortalLogin } = await import('@utils/auth')
    isPortalLogin.mockReturnValueOnce(true)
    Api.get.mockResolvedValueOnce({ keywords: [] })
    await getKeywordsApi('request')
    expect(Api.get).toHaveBeenCalledWith('/cportal/request/keywords', expect.anything())
  })
})

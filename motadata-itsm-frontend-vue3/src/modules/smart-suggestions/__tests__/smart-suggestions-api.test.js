import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
}))

import api from '@api'
import {
  smartSuggestionsApi,
  updateSmartSuggestionsApi,
  smartSuggestionsSupportedDataApi,
  smartSuggestionsAccuracyApi,
  smartSuggestionsTrainModelApi,
  getSuggestedFieldValueApi,
} from '../smart-suggestions-api.js'

describe('smart-suggestions-api', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('smartSuggestionsApi', () => {
    it('GETs {moduleName}/smartsuggestion and transforms the response', async () => {
      api.get.mockResolvedValueOnce({
        id: 1,
        model: 'request',
        fieldSuggestion: true,
        fields: ['priority'],
        minAccuracyLevel: 80,
        notificationText: 'note',
      })
      const result = await smartSuggestionsApi('request')
      expect(api.get).toHaveBeenCalledWith('request/smartsuggestion')
      expect(result).toEqual({
        id: 1,
        moduleName: 'request',
        fieldSuggestion: true,
        fields: ['priority'],
        minAccuracyLevel: 80,
        notificationText: 'note',
      })
    })

    it('transforms a null/empty server response into a stable empty shape', async () => {
      api.get.mockResolvedValueOnce(null)
      const result = await smartSuggestionsApi('request')
      expect(result).toEqual({
        id: undefined,
        moduleName: undefined,
        fieldSuggestion: undefined,
        fields: [],
        minAccuracyLevel: undefined,
        notificationText: undefined,
      })
    })

    it('defaults fields to [] when server omits the key', async () => {
      api.get.mockResolvedValueOnce({ id: 5, model: 'request' })
      const result = await smartSuggestionsApi('request')
      expect(result.fields).toEqual([])
    })
  })

  describe('updateSmartSuggestionsApi', () => {
    it('PATCHes /{moduleName}/smartsuggestion/{id} with transformed body', async () => {
      api.patch.mockResolvedValueOnce({ id: 5, model: 'request', fields: ['priority'] })
      await updateSmartSuggestionsApi('request', {
        id: 5,
        moduleName: 'request',
        fields: ['priority'],
        fieldSuggestion: true,
        minAccuracyLevel: 70,
        notificationText: 'kept',
      })
      const [url, body] = api.patch.mock.calls[0]
      expect(url).toBe('request/smartsuggestion/5')
      expect(body.model).toBe('request')
      expect(body.fields).toEqual(['priority'])
    })

    it('drops notificationText when fields does NOT include knowledge_base', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, model: 'request' })
      await updateSmartSuggestionsApi('request', {
        id: 1,
        moduleName: 'request',
        fields: ['priority'],
        notificationText: 'should-drop',
      })
      const [, body] = api.patch.mock.calls[0]
      expect(body.notificationText).toBe('')
    })

    it('keeps notificationText when fields includes knowledge_base', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, model: 'request' })
      await updateSmartSuggestionsApi('request', {
        id: 1,
        moduleName: 'request',
        fields: ['knowledge_base'],
        notificationText: 'kb-text',
      })
      const [, body] = api.patch.mock.calls[0]
      expect(body.notificationText).toBe('kb-text')
    })

    it('treats missing fields as empty (notificationText drops to "")', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updateSmartSuggestionsApi('request', {
        id: 1,
        moduleName: 'request',
        notificationText: 'x',
      })
      const [, body] = api.patch.mock.calls[0]
      expect(body.notificationText).toBe('')
    })

    it('returns the transformed response', async () => {
      api.patch.mockResolvedValueOnce({ id: 9, model: 'asset', fields: ['x'] })
      const result = await updateSmartSuggestionsApi('asset', { id: 9, moduleName: 'asset' })
      expect(result).toMatchObject({ id: 9, moduleName: 'asset' })
    })
  })

  describe('smartSuggestionsSupportedDataApi', () => {
    it('GETs /{moduleName}/smartsuggestiondata/supporteddata and groups by groupName', async () => {
      api.get.mockResolvedValueOnce({
        smartFieldDetails: [
          { groupName: 'Request', displayName: 'Priority', enumName: 'priority' },
          { groupName: 'Request', displayName: 'Status', enumName: 'status' },
          { groupName: 'Asset', displayName: 'Type', enumName: 'type' },
        ],
      })
      const result = await smartSuggestionsSupportedDataApi('request')
      expect(api.get).toHaveBeenCalledWith('/request/smartsuggestiondata/supporteddata')
      expect(Object.keys(result).sort()).toEqual(['Asset', 'Request'])
      expect(result.Request).toHaveLength(2)
      expect(result.Asset).toHaveLength(1)
    })

    it('returns an empty object when server returns no smartFieldDetails', async () => {
      api.get.mockResolvedValueOnce({})
      const result = await smartSuggestionsSupportedDataApi('request')
      expect(result).toEqual({})
    })

    it('renames groupName/displayName/enumName → group/name/paramName', async () => {
      api.get.mockResolvedValueOnce({
        smartFieldDetails: [{ groupName: 'G', displayName: 'D', enumName: 'E' }],
      })
      const result = await smartSuggestionsSupportedDataApi('request')
      expect(result.G[0]).toEqual({ group: 'G', name: 'D', paramName: 'E' })
    })
  })

  describe('smartSuggestionsAccuracyApi', () => {
    it('GETs {moduleName}/smartsuggestiondata and groups by smartField', async () => {
      api.get.mockResolvedValueOnce({
        objectList: [
          { smartField: 'priority', accuracy: 90 },
          { smartField: 'priority', accuracy: 85 },
          { smartField: 'status', accuracy: 70 },
        ],
      })
      const result = await smartSuggestionsAccuracyApi('request')
      expect(api.get).toHaveBeenCalledWith('request/smartsuggestiondata')
      expect(result.priority).toHaveLength(2)
      expect(result.status).toHaveLength(1)
    })

    it('returns an empty group map when objectList is missing', async () => {
      api.get.mockResolvedValueOnce({})
      const result = await smartSuggestionsAccuracyApi('request')
      expect(result).toEqual({})
    })
  })

  describe('smartSuggestionsTrainModelApi', () => {
    it('POSTs /{moduleName}/smartsuggestion/trainmodel with the data payload', async () => {
      api.post.mockResolvedValueOnce({})
      await smartSuggestionsTrainModelApi('request', { force: true })
      expect(api.post).toHaveBeenCalledWith(
        '/request/smartsuggestion/trainmodel',
        { force: true },
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('getSuggestedFieldValueApi', () => {
    it('POSTs {moduleName}/suggestions with objectIds and notify:false; returns objectList', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1, suggested: 'high' }] })
      const result = await getSuggestedFieldValueApi('request', [1, 2])
      expect(api.post).toHaveBeenCalledWith(
        'request/suggestions',
        { objectIds: [1, 2] },
        { notify: false }
      )
      expect(result).toEqual([{ id: 1, suggested: 'high' }])
    })
  })
})

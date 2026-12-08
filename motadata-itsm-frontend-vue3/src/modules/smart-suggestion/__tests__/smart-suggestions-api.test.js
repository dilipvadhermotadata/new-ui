import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key, opts) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import api from '@/api'
import {
  smartSuggestionsApi,
  updateSmartSuggestionsApi,
  smartSuggestionsSupportedDataApi,
  smartSuggestionsAccuracyApi,
  smartSuggestionsTrainModelApi,
  getSuggestedFieldValueApi,
} from '../smart-suggestions-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('smart-suggestions-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('smartSuggestionsApi', () => {
    it('calls GET :moduleName/smartsuggestion', async () => {
      api.get.mockResolvedValue({
        id: 1,
        model: 'request',
        fieldSuggestion: true,
        fields: ['category'],
        minAccuracyLevel: 80,
        notificationText: 'text',
      })
      const result = await smartSuggestionsApi('request')
      expect(api.get).toHaveBeenCalledWith('request/smartsuggestion')
      expect(result.id).toBe(1)
      expect(result.moduleName).toBe('request')
      expect(result.fields).toEqual(['category'])
    })

    it('transforms empty response to default shape', async () => {
      api.get.mockResolvedValue(null)
      const result = await smartSuggestionsApi('request')
      expect(result.fields).toEqual([])
    })

    it('uses different module names correctly', async () => {
      api.get.mockResolvedValue({ id: 2, model: 'problem', fields: [], fieldSuggestion: false })
      await smartSuggestionsApi('problem')
      expect(api.get).toHaveBeenCalledWith('problem/smartsuggestion')
    })
  })

  describe('updateSmartSuggestionsApi', () => {
    it('calls PATCH :moduleName/smartsuggestion/:id with transformed data', async () => {
      api.patch.mockResolvedValue({
        id: 5,
        model: 'request',
        fields: ['category'],
        fieldSuggestion: true,
        minAccuracyLevel: 75,
        notificationText: '',
      })
      const result = await updateSmartSuggestionsApi('request', {
        id: 5,
        moduleName: 'request',
        fieldSuggestion: true,
        fields: ['category'],
        minAccuracyLevel: 75,
        notificationText: '',
      })
      expect(api.patch).toHaveBeenCalledWith(
        'request/smartsuggestion/5',
        expect.objectContaining({
          model: 'request',
          fieldSuggestion: true,
          fields: ['category'],
          minAccuracyLevel: 75,
        }),
        expect.any(Object)
      )
      expect(result.moduleName).toBe('request')
    })

    it('strips notificationText when knowledge_base not in fields', async () => {
      api.patch.mockResolvedValue({
        id: 1,
        model: 'request',
        fields: ['category'],
        fieldSuggestion: true,
      })
      await updateSmartSuggestionsApi('request', {
        id: 1,
        moduleName: 'request',
        fieldSuggestion: true,
        fields: ['category'],
        notificationText: 'should be stripped',
      })
      expect(api.patch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ notificationText: '' }),
        expect.any(Object)
      )
    })

    it('keeps notificationText when knowledge_base is in fields', async () => {
      api.patch.mockResolvedValue({
        id: 1,
        model: 'request',
        fields: ['knowledge_base'],
        fieldSuggestion: true,
      })
      await updateSmartSuggestionsApi('request', {
        id: 1,
        moduleName: 'request',
        fieldSuggestion: true,
        fields: ['knowledge_base'],
        notificationText: 'suggest KB',
      })
      expect(api.patch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ notificationText: 'suggest KB' }),
        expect.any(Object)
      )
    })
  })

  describe('smartSuggestionsSupportedDataApi', () => {
    it('calls GET /:moduleName/smartsuggestiondata/supporteddata', async () => {
      api.get.mockResolvedValue({
        smartFieldDetails: [
          { groupName: 'Fields', displayName: 'Category', enumName: 'category' },
          { groupName: 'Fields', displayName: 'Technician', enumName: 'technician_group' },
        ],
      })
      const result = await smartSuggestionsSupportedDataApi('request')
      expect(api.get).toHaveBeenCalledWith('/request/smartsuggestiondata/supporteddata')
      expect(result).toHaveProperty('Fields')
      expect(result.Fields).toHaveLength(2)
    })

    it('handles empty smartFieldDetails', async () => {
      api.get.mockResolvedValue({ smartFieldDetails: [] })
      const result = await smartSuggestionsSupportedDataApi('request')
      expect(result).toEqual({})
    })

    it('groups fields by groupName', async () => {
      api.get.mockResolvedValue({
        smartFieldDetails: [
          { groupName: 'Group A', displayName: 'Field 1', enumName: 'field_1' },
          { groupName: 'Group B', displayName: 'Field 2', enumName: 'field_2' },
        ],
      })
      const result = await smartSuggestionsSupportedDataApi('request')
      expect(result).toHaveProperty('Group A')
      expect(result).toHaveProperty('Group B')
    })
  })

  describe('smartSuggestionsAccuracyApi', () => {
    it('calls GET :moduleName/smartsuggestiondata', async () => {
      api.get.mockResolvedValue({
        objectList: [
          { smartField: 'category', accuracy: 85 },
          { smartField: 'category', accuracy: 90 },
          { smartField: 'technician_group', accuracy: 75 },
        ],
      })
      const result = await smartSuggestionsAccuracyApi('request')
      expect(api.get).toHaveBeenCalledWith('request/smartsuggestiondata')
      expect(result).toHaveProperty('category')
      expect(result.category).toHaveLength(2)
      expect(result).toHaveProperty('technician_group')
    })

    it('returns empty object when objectList is empty', async () => {
      api.get.mockResolvedValue({ objectList: [] })
      const result = await smartSuggestionsAccuracyApi('request')
      expect(result).toEqual({})
    })
  })

  describe('smartSuggestionsTrainModelApi', () => {
    it('calls POST /:moduleName/smartsuggestion/trainmodel with data', async () => {
      api.post.mockResolvedValue({})
      const data = { fields: ['category', 'technician_group'] }
      await smartSuggestionsTrainModelApi('request', data)
      expect(api.post).toHaveBeenCalledWith(
        '/request/smartsuggestion/trainmodel',
        data,
        expect.any(Object)
      )
    })
  })

  describe('getSuggestedFieldValueApi', () => {
    it('calls POST :moduleName/suggestions with objectIds', async () => {
      const mockList = [{ id: 1, field: 'category' }]
      api.post.mockResolvedValue({ objectList: mockList })
      const result = await getSuggestedFieldValueApi('request', [1, 2, 3])
      expect(api.post).toHaveBeenCalledWith(
        'request/suggestions',
        { objectIds: [1, 2, 3] },
        expect.objectContaining({ notify: false })
      )
      expect(result).toBe(mockList)
    })
  })
})

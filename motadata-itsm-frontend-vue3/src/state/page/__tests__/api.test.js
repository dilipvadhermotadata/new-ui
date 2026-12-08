import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/search', () => ({
  transformSearch: vi.fn((moduleName, data) => data),
  transformSearchForServer: vi.fn((moduleName, data) => data),
}))

import {
  transformModuleName,
  getSavedSearchApi,
  saveSearchApi,
  updateSearchApi,
  removeSearchApi,
} from '../api.js'
import { transformSearch, transformSearchForServer } from '@data/search'

describe('Page API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformModuleName', () => {
    it('returns agent for patch_computers', async () => {
      const Constants = (await import('@constants')).default
      expect(transformModuleName(Constants.PATCH_COMPUTERS)).toBe(Constants.AGENT)
    })

    it('returns agent for packages_computers', async () => {
      const Constants = (await import('@constants')).default
      expect(transformModuleName(Constants.PACKAGES_COMPUTERS)).toBe(Constants.AGENT)
    })

    it('returns agent for endpoint_scope', async () => {
      const Constants = (await import('@constants')).default
      expect(transformModuleName(Constants.VULN_ENDPOINT_SCOPE)).toBe(Constants.AGENT)
    })

    it('returns user for technician', async () => {
      const Constants = (await import('@constants')).default
      expect(transformModuleName(Constants.TECHNICIAN)).toBe(Constants.USER)
    })

    it('returns user for requester', async () => {
      const Constants = (await import('@constants')).default
      expect(transformModuleName(Constants.REQUESTER)).toBe(Constants.USER)
    })

    it('returns remote_deployment for patch_remote_deployment', async () => {
      const Constants = (await import('@constants')).default
      expect(transformModuleName(Constants.PATCH_REMOTE_DEPLOYMENT)).toBe(
        Constants.REMOTE_DEPLOYMENT
      )
    })

    it('returns remote_deployment for packages_remote_deployment', async () => {
      const Constants = (await import('@constants')).default
      expect(transformModuleName(Constants.PACKAGES_REMOTE_DEPLOYMENT)).toBe(
        Constants.REMOTE_DEPLOYMENT
      )
    })

    it('returns the same module name when no mapping needed', () => {
      expect(transformModuleName('request')).toBe('request')
      expect(transformModuleName('problem')).toBe('problem')
    })

    it('returns the same name for other unmapped modules', () => {
      expect(transformModuleName('change')).toBe('change')
      expect(transformModuleName('asset')).toBe('asset')
      expect(transformModuleName('knowledge')).toBe('knowledge')
    })

    it('returns the input when given undefined', () => {
      expect(transformModuleName(undefined)).toBe(undefined)
    })

    it('returns the input when given null', () => {
      expect(transformModuleName(null)).toBe(null)
    })
  })

  describe('getSavedSearchApi', () => {
    it('calls POST to the correct byqual endpoint', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSavedSearchApi('request')
      expect(Api.post).toHaveBeenCalledWith('request/qual/search/byqual', {}, expect.any(Object))
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSavedSearchApi('request')
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('uses provided limit', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSavedSearchApi('request', 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({ params: expect.objectContaining({ size: 10 }) })
      )
    })

    it('uses provided offset', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSavedSearchApi('request', 10, 20)
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({ params: expect.objectContaining({ offset: 20 }) })
      )
    })

    it('defaults offset to 0 when not provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSavedSearchApi('request')
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({ params: expect.objectContaining({ offset: 0 }) })
      )
    })

    it('maps each item through transformSearch', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
      })
      await getSavedSearchApi('request')
      expect(transformSearch).toHaveBeenCalledTimes(2)
    })

    it('returns empty array when objectList is missing', async () => {
      Api.post.mockResolvedValueOnce({})
      const result = await getSavedSearchApi('request')
      expect(result).toEqual([])
    })

    it('passes extra params to the API call', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSavedSearchApi('request', undefined, undefined, { foo: 'bar' })
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({ params: expect.objectContaining({ foo: 'bar' }) })
      )
    })

    it('sets notify to false', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSavedSearchApi('request')
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({ notify: false })
      )
    })

    it('returns empty array when objectList is null', async () => {
      Api.post.mockResolvedValueOnce({ objectList: null })
      const result = await getSavedSearchApi('request')
      expect(result).toEqual([])
    })

    it('calls transformSearch with the transformed module name', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'Test' }],
      })
      await getSavedSearchApi('technician')
      // transformModuleName('technician') returns 'user'
      expect(transformSearch).toHaveBeenCalledWith('user', { id: 1, name: 'Test' })
    })

    it('uses limit of 0 when 0 is explicitly passed', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSavedSearchApi('request', 0, 0)
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({ params: expect.objectContaining({ size: 0 }) })
      )
    })

    it('merges extra params with default offset and size', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSavedSearchApi('request', undefined, undefined, { sortBy: 'name', order: 'asc' })
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({
          params: expect.objectContaining({
            offset: 0,
            size: 1000,
            sortBy: 'name',
            order: 'asc',
          }),
        })
      )
    })

    it('defaults params to empty object when not provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSavedSearchApi('request')
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({
          params: { offset: 0, size: 1000 },
        })
      )
    })

    it('uses offset 0 when offset is null', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getSavedSearchApi('request', 10, null)
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0 }),
        })
      )
    })
  })

  describe('saveSearchApi', () => {
    it('calls POST to {moduleName}/qual', async () => {
      Api.post.mockResolvedValueOnce({ id: 1, name: 'Test' })
      await saveSearchApi('request', { name: 'Test', qualifications: [] })
      expect(Api.post).toHaveBeenCalledWith('request/qual', expect.any(Object), expect.any(Object))
    })

    it('includes a success message option', async () => {
      Api.post.mockResolvedValueOnce({ id: 1, name: 'Test' })
      await saveSearchApi('request', { name: 'Test', qualifications: [] })
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('returns transformed search data', async () => {
      const mockResponse = { id: 1, name: 'New Search' }
      Api.post.mockResolvedValueOnce(mockResponse)
      transformSearch.mockReturnValueOnce({ id: 1, name: 'New Search', qualifications: [] })
      const result = await saveSearchApi('request', { name: 'New Search', qualifications: [] })
      expect(result).toEqual({ id: 1, name: 'New Search', qualifications: [] })
    })

    it('calls transformSearchForServer with transformed module name and search', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const search = { name: 'Test', qualifications: [{ field: 'status' }] }
      await saveSearchApi('technician', search)
      // transformModuleName('technician') returns 'user'
      expect(transformSearchForServer).toHaveBeenCalledWith('user', search)
    })

    it('calls transformSearch with transformed module name on response', async () => {
      const mockResponse = { id: 1, name: 'Saved' }
      Api.post.mockResolvedValueOnce(mockResponse)
      await saveSearchApi('patch_computers', { name: 'Saved', qualifications: [] })
      // transformModuleName('patch_computers') returns 'agent'
      expect(transformSearch).toHaveBeenCalledWith('agent', mockResponse)
    })
  })

  describe('updateSearchApi', () => {
    it('calls PATCH to {moduleName}/qual/{id}', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5, name: 'Updated' })
      await updateSearchApi('request', { id: 5, name: 'Updated', qualifications: [] })
      expect(Api.patch).toHaveBeenCalledWith(
        'request/qual/5',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('includes a success message option', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5, name: 'Updated' })
      await updateSearchApi('request', { id: 5, name: 'Updated', qualifications: [] })
      expect(Api.patch).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('returns transformed search data', async () => {
      const mockResponse = { id: 5, name: 'Updated' }
      Api.patch.mockResolvedValueOnce(mockResponse)
      transformSearch.mockReturnValueOnce({ id: 5, name: 'Updated', qualifications: [] })
      const result = await updateSearchApi('request', {
        id: 5,
        name: 'Updated',
        qualifications: [],
      })
      expect(result).toEqual({ id: 5, name: 'Updated', qualifications: [] })
    })

    it('calls transformSearchForServer with transformed module name', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5 })
      const search = { id: 5, name: 'Updated', qualifications: [] }
      await updateSearchApi('requester', search)
      // transformModuleName('requester') returns 'user'
      expect(transformSearchForServer).toHaveBeenCalledWith('user', search)
    })

    it('calls transformSearch with transformed module name on response', async () => {
      const mockResponse = { id: 5, name: 'Updated' }
      Api.patch.mockResolvedValueOnce(mockResponse)
      await updateSearchApi('packages_computers', { id: 5, name: 'Updated', qualifications: [] })
      // transformModuleName('packages_computers') returns 'agent'
      expect(transformSearch).toHaveBeenCalledWith('agent', mockResponse)
    })
  })

  describe('removeSearchApi', () => {
    it('calls DELETE to {moduleName}/qual/{id}', async () => {
      Api.delete.mockResolvedValueOnce({})
      await removeSearchApi('request', 10)
      expect(Api.delete).toHaveBeenCalledWith('request/qual/10', expect.any(Object))
    })

    it('includes a success message option', async () => {
      Api.delete.mockResolvedValueOnce({})
      await removeSearchApi('request', 10)
      expect(Api.delete).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('returns the API response', async () => {
      Api.delete.mockResolvedValueOnce({ success: true })
      const result = await removeSearchApi('request', 10)
      expect(result).toEqual({ success: true })
    })

    it('uses the correct endpoint format with module name and id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await removeSearchApi('problem', 42)
      expect(Api.delete).toHaveBeenCalledWith('problem/qual/42', expect.any(Object))
    })
  })
})

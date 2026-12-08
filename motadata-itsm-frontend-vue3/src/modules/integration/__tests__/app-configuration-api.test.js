import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

import {
  transformAppConfiguration,
  getAppConfigurationSearchByQualApi,
  deleteAppConfigurationApi,
} from '../app-configuration-api'

describe('app-configuration-api', () => {
  beforeEach(() => { vi.clearAllMocks() })

  describe('transformAppConfiguration', () => {
    it('maps all fields correctly', () => {
      const raw = {
        id: 1,
        name: 'MyApp',
        description: 'Desc',
        identifier: 'my-app',
        inActive: false,
        dynamicProperties: { a: 1 },
        mappingProperties: { b: 2 },
        staticProperties: { c: 3 },
        removed: false,
        updatedTime: 1700000000000,
        updatedById: 42,
        updatebleOob: true,
        deleteableOob: false,
      }
      const result = transformAppConfiguration(raw)
      expect(result).toEqual({
        id: 1,
        name: 'MyApp',
        description: 'Desc',
        identifier: 'my-app',
        inActive: false,
        dynamicProperties: { a: 1 },
        mappingProperties: { b: 2 },
        staticProperties: { c: 3 },
        archived: false,
        updatedAt: 1700000000000,
        updatedBy: 42,
        canEdit: true,
        canDelete: false,
      })
    })
  })

  describe('getAppConfigurationSearchByQualApi', () => {
    it('posts to correct endpoint with pagination', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAppConfigurationSearchByQualApi({}, 25, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/app-configuration/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 25 } })
      )
    })

    it('uses default size 1000', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAppConfigurationSearchByQualApi({})
      const [, , options] = Api.post.mock.calls[0]
      expect(options.params.size).toBe(1000)
    })

    it('transforms items and returns total', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'App', removed: false }],
        totalCount: 1,
      })
      const result = await getAppConfigurationSearchByQualApi({})
      expect(result.total).toBe(1)
      expect(result.items[0].id).toBe(1)
      expect(result.items[0]).toHaveProperty('archived')
    })
  })

  describe('deleteAppConfigurationApi', () => {
    it('deletes app-configuration/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteAppConfigurationApi(5)
      expect(Api.delete).toHaveBeenCalledWith('app-configuration/5', expect.any(Object))
    })
  })
})

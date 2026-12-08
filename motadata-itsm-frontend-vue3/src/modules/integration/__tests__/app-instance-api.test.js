import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

import {
  getAppInstancesApi,
  createAppInstanceApi,
  updateAppInstanceApi,
  deleteAppInstanceApi,
} from '../app-instance-api'

describe('app-instance-api', () => {
  beforeEach(() => { vi.clearAllMocks() })

  describe('getAppInstancesApi', () => {
    it('posts to correct endpoint including resource id', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAppInstancesApi({}, 42, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/app-instance/42/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('returns items and total', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAppInstancesApi({}, 1)
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('uses default size 1000', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAppInstancesApi({}, 1)
      const [, , options] = Api.post.mock.calls[0]
      expect(options.params.size).toBe(1000)
    })
  })

  describe('createAppInstanceApi', () => {
    it('posts to /app-instance/:refId', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createAppInstanceApi({ name: 'inst' }, 10)
      expect(Api.post).toHaveBeenCalledWith('/app-instance/10', { name: 'inst' }, expect.any(Object))
    })
  })

  describe('updateAppInstanceApi', () => {
    it('patches /app-instance/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5 })
      await updateAppInstanceApi({ id: 5, name: 'updated' })
      expect(Api.patch).toHaveBeenCalledWith('/app-instance/5', { id: 5, name: 'updated' }, expect.any(Object))
    })
  })

  describe('deleteAppInstanceApi', () => {
    it('deletes /app-instance/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteAppInstanceApi(5)
      expect(Api.delete).toHaveBeenCalledWith('/app-instance/5', expect.any(Object))
    })
  })
})

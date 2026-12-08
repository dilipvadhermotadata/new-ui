import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'test-guid'),
}))

import Api from '@api'
import {
  getAssetCiUniqeIdentifiersApi,
  createAssetCiUniqeIdentifierApi,
  removeAssetCiUniqeIdentifireApi,
  updateAssetCiUniqeIdentifierApi,
  getUniqeIdentifierSupportDataApi,
  bulkUpdateUniqueIdentifierApi,
} from '../../api/asset-ci-unique-idetifier-api'

describe('asset-ci-unique-identifier API', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('getAssetCiUniqeIdentifiersApi posts to correct endpoint', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1, uniqueIdentifierFields: [] }], totalCount: 1 })
    const result = await getAssetCiUniqeIdentifiersApi('asset', 10, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      'asset/10/unique-indentifier/search/byqual',
      {},
      expect.objectContaining({ params: expect.objectContaining({ offset: 0 }) })
    )
    expect(result).toHaveProperty('items')
    expect(result).toHaveProperty('total', 1)
  })

  it('createAssetCiUniqeIdentifierApi posts to correct endpoint', async () => {
    Api.post.mockResolvedValueOnce({ id: 1, uniqueIdentifierFields: ['field1'] })
    await createAssetCiUniqeIdentifierApi('asset', 5, { uniqueIdentifierFields: ['field1'] })
    expect(Api.post).toHaveBeenCalledWith(
      'asset/5/unique-indentifier',
      { uniqueIdentifierFields: ['field1'] },
      expect.any(Object)
    )
  })

  it('removeAssetCiUniqeIdentifireApi deletes correct endpoint', async () => {
    Api.delete.mockResolvedValueOnce({})
    await removeAssetCiUniqeIdentifireApi({ id: 99 })
    expect(Api.delete).toHaveBeenCalledWith('unique-indentifier/99', expect.any(Object))
  })

  it('updateAssetCiUniqeIdentifierApi patches correct endpoint', async () => {
    Api.patch.mockResolvedValueOnce({ id: 1, uniqueIdentifierFields: [] })
    await updateAssetCiUniqeIdentifierApi({ id: 7, uniqueIdentifierFields: ['x'] })
    expect(Api.patch).toHaveBeenCalledWith(
      'unique-indentifier/7',
      { uniqueIdentifierFields: ['x'] },
      expect.any(Object)
    )
  })

  it('getUniqeIdentifierSupportDataApi calls GET /supportedData', async () => {
    Api.get.mockResolvedValueOnce({})
    await getUniqeIdentifierSupportDataApi()
    expect(Api.get).toHaveBeenCalledWith('unique-indentifier/supportedData')
  })

  it('bulkUpdateUniqueIdentifierApi patches bulk endpoint', async () => {
    Api.patch.mockResolvedValueOnce({})
    await bulkUpdateUniqueIdentifierApi([{ id: 1, order: 1 }, { id: 2, order: 2 }])
    expect(Api.patch).toHaveBeenCalledWith(
      '/unique-indentifier/bulk/update',
      { 1: { objOrder: 1 }, 2: { objOrder: 2 } },
      expect.any(Object)
    )
  })
})

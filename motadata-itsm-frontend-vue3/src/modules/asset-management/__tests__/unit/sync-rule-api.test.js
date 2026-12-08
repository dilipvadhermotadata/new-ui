import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
}))
vi.mock('@/data/sync-rule', () => ({
  transformSyncRule: vi.fn((d) => ({ ...d, transformed: true })),
  transformSyncRuleForServer: vi.fn((d) => ({ ...d, server: true })),
  transformSyncRuleForList: vi.fn((d) => ({ ...d, list: true })),
}))
vi.mock('@/data/workflow', () => ({
  transformSupportData: vi.fn((d) => d),
}))

import Api from '@api'
import {
  getSupportDataApi,
  createSyncRuleApi,
  getSyncRuleApi,
  getSyncRulesApi,
  updateSyncRuleApi,
  bulkUpdateSyncRuleApi,
  toggleEnableApi,
  deleteSyncRuleApi,
} from '../../api/sync-rule-api'

describe('sync-rule API', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('getSupportDataApi calls GET workflow/supportedData', async () => {
    Api.get.mockResolvedValueOnce({})
    await getSupportDataApi('asset', 1)
    expect(Api.get).toHaveBeenCalledWith('asset/workflow/supportedData')
  })

  it('createSyncRuleApi posts to correct endpoint', async () => {
    Api.post.mockResolvedValueOnce({ id: 1 })
    await createSyncRuleApi('asset', 5, { name: 'Rule 1' })
    expect(Api.post).toHaveBeenCalledWith('asset/5/syncrule', expect.any(Object), expect.any(Object))
  })

  it('getSyncRuleApi calls GET /syncrule/:id', async () => {
    Api.get.mockResolvedValueOnce({ id: 3 })
    await getSyncRuleApi(3)
    expect(Api.get).toHaveBeenCalledWith('/syncrule/3')
  })

  it('getSyncRulesApi posts to correct module endpoint', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    const result = await getSyncRulesApi({ moduleName: 'asset', parentId: 10 }, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      '/asset/10/syncrule/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
    expect(result).toHaveProperty('items')
    expect(result).toHaveProperty('total', 0)
  })

  it('updateSyncRuleApi patches /syncrule/:id', async () => {
    Api.patch.mockResolvedValueOnce({ id: 7 })
    await updateSyncRuleApi({ id: 7, name: 'Updated' })
    expect(Api.patch).toHaveBeenCalledWith('/syncrule/7', expect.any(Object), expect.any(Object))
  })

  it('bulkUpdateSyncRuleApi patches bulk endpoint', async () => {
    Api.patch.mockResolvedValueOnce({})
    await bulkUpdateSyncRuleApi('asset', [{ id: 1, order: 1 }, { id: 2, order: 2 }])
    expect(Api.patch).toHaveBeenCalledWith(
      'asset/syncrule/bulk/update',
      { 1: { objOrder: 1 }, 2: { objOrder: 2 } },
      expect.any(Object)
    )
  })

  it('toggleEnableApi patches /syncrule/:id', async () => {
    Api.patch.mockResolvedValueOnce({ id: 4 })
    await toggleEnableApi(4, { disabled: false })
    expect(Api.patch).toHaveBeenCalledWith('/syncrule/4', { disabled: false }, expect.any(Object))
  })

  it('deleteSyncRuleApi deletes /syncrule/:id', async () => {
    Api.delete.mockResolvedValueOnce({})
    await deleteSyncRuleApi(9)
    expect(Api.delete).toHaveBeenCalledWith('/syncrule/9', expect.any(Object))
  })
})

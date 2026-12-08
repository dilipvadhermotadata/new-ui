import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))
import { createPinia, setActivePinia } from 'pinia'
import { shallowMount } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
  buildNameFilterQuery: vi.fn((n) => ({ name: n })),
}))
vi.mock('@data/asset-type', () => ({
  transformAssetType: vi.fn((d) => ({ id: d.id, name: d.name })),
  transformAssetTypeForServer: vi.fn((d) => ({ ...d })),
}))
vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'test-id'),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: { moduleName: 'asset' }, meta: {}, name: '' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))

import Api from '@api'
import {
  searchAssetTypesApi,
  createAssetTypeApi,
  updateAssetTypeApi,
  removeAssetTypeApi,
} from '../../api/asset-type-api'

describe('Asset Type CRUD Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  describe('List → Create flow', () => {
    it('fetches asset types on list load', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1, name: 'Hardware' }], totalCount: 1 })
      const result = await searchAssetTypesApi('asset', 'assettype', {}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/asset/assettype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('creates a new asset type and returns transformed result', async () => {
      Api.post.mockResolvedValueOnce({ id: 2, name: 'Software' })
      const result = await createAssetTypeApi('asset', 'assettype', { name: 'Software' })
      expect(Api.post).toHaveBeenCalledWith(
        '/asset/assettype',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 2)
      expect(result).toHaveProperty('name', 'Software')
    })

    it('creates a CI type using citype endpoint', async () => {
      Api.post.mockResolvedValueOnce({ id: 3, name: 'Server' })
      await createAssetTypeApi('asset', 'citype', { name: 'Server' })
      expect(Api.post).toHaveBeenCalledWith('/asset/citype', expect.any(Object), expect.any(Object))
    })
  })

  describe('Edit flow', () => {
    it('updates an existing asset type', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1, name: 'Hardware Updated' })
      const result = await updateAssetTypeApi('asset', 'assettype', {
        id: 1,
        name: 'Hardware Updated',
      })
      expect(Api.patch).toHaveBeenCalledWith(
        '/asset/assettype/1',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 1)
    })
  })

  describe('Delete flow', () => {
    it('removes an asset type', async () => {
      Api.delete.mockResolvedValueOnce({})
      await removeAssetTypeApi('asset', 'assettype', { id: 5 })
      expect(Api.delete).toHaveBeenCalledWith('/asset/assettype/5', expect.any(Object))
    })
  })

  describe('Search flow', () => {
    it('filters asset types by name', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1, name: 'Hardware' }], totalCount: 1 })
      const result = await searchAssetTypesApi('asset', 'assettype', { name: 'Hard' }, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/asset/assettype/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
      expect(result.items).toHaveLength(1)
    })

    it('returns empty list when no types match', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await searchAssetTypesApi('asset', 'assettype', { name: 'NoMatch' }, 10, 0)
      expect(result.items).toHaveLength(0)
      expect(result.total).toBe(0)
    })
  })
})

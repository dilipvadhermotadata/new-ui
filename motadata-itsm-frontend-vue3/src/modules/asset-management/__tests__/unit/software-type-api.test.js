import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildNameFilterQuery: vi.fn((n) => ({ name: n })),
}))
vi.mock('@data/software-type', () => ({
  transformSoftwareType: vi.fn((d) => ({ ...d, transformed: true })),
  transformSoftwareTypeForServer: vi.fn((d) => ({ ...d, server: true })),
}))

import Api from '@api'
import {
  getSoftwareTypesApi,
  createSoftwareTypeApi,
  removeSoftwareTypeApi,
  updateSoftwareTypeApi,
} from '../../api/software-type-api'

describe('software-type API', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('getSoftwareTypesApi posts to /asset/softwaretype/search/byqual', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1, objOrder: 1 }], totalCount: 1 })
    const result = await getSoftwareTypesApi({}, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      '/asset/softwaretype/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
    expect(result).toHaveProperty('items')
    expect(result).toHaveProperty('total', 1)
  })

  it('getSoftwareTypesApi filters by name', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getSoftwareTypesApi({ name: 'Test' }, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      '/asset/softwaretype/search/byqual',
      expect.objectContaining({ qualDetails: expect.any(Object) }),
      expect.any(Object)
    )
  })

  it('createSoftwareTypeApi posts to /asset/softwaretype', async () => {
    Api.post.mockResolvedValueOnce({ id: 1 })
    await createSoftwareTypeApi({ name: 'New Type' })
    expect(Api.post).toHaveBeenCalledWith('/asset/softwaretype', expect.any(Object), expect.any(Object))
  })

  it('removeSoftwareTypeApi deletes /asset/softwaretype/:id', async () => {
    Api.delete.mockResolvedValueOnce({})
    await removeSoftwareTypeApi({ id: 5 })
    expect(Api.delete).toHaveBeenCalledWith('/asset/softwaretype/5', expect.any(Object))
  })

  it('updateSoftwareTypeApi patches /asset/softwaretype/:id', async () => {
    Api.patch.mockResolvedValueOnce({ id: 3 })
    await updateSoftwareTypeApi({ id: 3, name: 'Updated' })
    expect(Api.patch).toHaveBeenCalledWith('/asset/softwaretype/3', expect.any(Object), expect.any(Object))
  })
})

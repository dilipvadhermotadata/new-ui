import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({ default: { post: vi.fn(), delete: vi.fn(), patch: vi.fn() } }))
vi.mock('@utils/get-module-translator', () => ({ getRootTranslator: () => (k) => k, getRootPluaralTranslator: () => (k) => k }))
vi.mock('@data/location', () => ({
  transformLocation: vi.fn((d) => ({ ...d, _t: 'loc' })),
  transformLocationForServer: vi.fn((d) => ({ ...d, _s: true })),
}))

import api from '@api'
import { createLocationsApi, removeLocationApi, updateLocationApi, updateLocationsApi } from '../location-api'

describe('location-api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('createLocationsApi posts to location and transforms', async () => {
    api.post.mockResolvedValueOnce({ id: 1 })
    const result = await createLocationsApi({ name: 'HQ' })
    expect(api.post).toHaveBeenCalledWith('location', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'loc')
  })

  it('removeLocationApi deletes location/{id}', async () => {
    api.delete.mockResolvedValueOnce({})
    await removeLocationApi({ id: 4 })
    expect(api.delete).toHaveBeenCalledWith('location/4', expect.any(Object))
  })

  it('updateLocationApi patches location/{id} and transforms', async () => {
    api.patch.mockResolvedValueOnce({ id: 3 })
    const result = await updateLocationApi({ id: 3, name: 'Branch' })
    expect(api.patch).toHaveBeenCalledWith('location/3', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'loc')
  })

  it('updateLocationsApi bulk patches with objOrder', async () => {
    api.patch.mockResolvedValueOnce({})
    await updateLocationsApi([{ id: 1, name: 'A' }, { id: 2, name: 'B' }])
    expect(api.patch).toHaveBeenCalledWith('location/bulk/update', { 1: { name: 'A', objOrder: 1 }, 2: { name: 'B', objOrder: 2 } }, expect.any(Object))
  })
})

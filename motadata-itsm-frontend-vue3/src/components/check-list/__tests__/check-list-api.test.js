import { describe, it, expect, vi } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    post: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    patch: vi.fn().mockResolvedValue({ id: 1 }),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

vi.mock('@/data/check-list', () => ({
  transformCheckList: (d) => ({ ...d, transformed: true }),
  transformCheckListForServer: (d) => d,
}))

vi.mock('@/utils/auth', () => ({
  isPortalLogin: () => false,
}))

import { getCheckListApi, createCheckListApi, removeCheckListApi, updateCheckListApi } from '../check-list-api'
import api from '@/api'

describe('check-list-api', () => {
  it('getCheckListApi calls api.post and returns mapped items', async () => {
    api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }] })
    const result = await getCheckListApi('request', 1)
    expect(api.post).toHaveBeenCalled()
    expect(result[0].transformed).toBe(true)
  })

  it('createCheckListApi calls api.post', async () => {
    await createCheckListApi('request', 1, { name: 'test' })
    expect(api.post).toHaveBeenCalled()
  })

  it('removeCheckListApi calls api.delete', async () => {
    await removeCheckListApi('request', 1, { id: 10 })
    expect(api.delete).toHaveBeenCalled()
  })

  it('updateCheckListApi calls api.patch', async () => {
    await updateCheckListApi('request', 1, { id: 10, name: 'updated' })
    expect(api.patch).toHaveBeenCalled()
  })
})

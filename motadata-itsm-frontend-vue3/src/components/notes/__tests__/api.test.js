import { describe, it, expect, vi } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    post: vi.fn().mockResolvedValue({ id: 1 }),
    patch: vi.fn().mockResolvedValue({ id: 1 }),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@data/notes', () => ({
  transformNotes: (d) => ({ ...d, transformed: true }),
  transformNotesForServer: (d) => d,
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

import { getNoteApi, createNoteApi, updateNoteApi, deleteNoteApi } from '../api'
import api from '@api'

describe('notes/api', () => {
  it('getNoteApi calls api.get and returns items', async () => {
    api.get.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getNoteApi('request', 1, 25, 0)
    expect(api.get).toHaveBeenCalled()
    expect(result.items[0].transformed).toBe(true)
    expect(result.total).toBe(1)
  })

  it('createNoteApi calls api.post', async () => {
    await createNoteApi('request', 1, { body: 'test' })
    expect(api.post).toHaveBeenCalled()
  })

  it('updateNoteApi calls api.patch', async () => {
    await updateNoteApi('request', 1, { id: 10, body: 'updated' })
    expect(api.patch).toHaveBeenCalled()
  })

  it('deleteNoteApi calls api.delete', async () => {
    await deleteNoteApi('request', 1, { id: 10 })
    expect(api.delete).toHaveBeenCalled()
  })
})

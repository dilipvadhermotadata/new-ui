import { describe, it, expect, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('@/api', () => ({ default: { post: vi.fn(() => Promise.resolve({ id: 1 })) } }))
vi.mock('@/utils/get-module-translator', async (importOriginal) => ({
  ...(await importOriginal()),
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/access-scope', () => ({
  transformAccessScope: (d) => d,
  transformAccessScopeForServer: (d) => d,
}))

// The api is imported first on purpose: the api <-> store import cycle must resolve with real
// modules, which the mocked-helpers api tests can't show.
import { createAccessScopeApi } from '@/modules/access-scope/access-scope-api'
import { useAccessScopeStore } from '../accessScopeStore'

describe('access scope api <-> store import cycle', () => {
  it('a real create clears the real store', async () => {
    setActivePinia(createPinia())
    const store = useAccessScopeStore()
    store.records = { 1: { id: 1 } }

    await createAccessScopeApi({ name: 'New' })

    expect(store.records).toEqual({})
  })
})

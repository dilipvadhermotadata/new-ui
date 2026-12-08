import { describe, it, expect, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('@api', () => ({ default: { post: vi.fn(() => Promise.resolve({ id: 1 })) } }))
vi.mock('@utils/get-module-translator', async (importOriginal) => ({
  ...(await importOriginal()),
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/vendor-catalog', () => ({
  transformVendorCatalog: (d) => d,
  transformVendorCatalogForServer: (d) => d,
}))

// The api is imported first on purpose: the api <-> store import cycle must
// resolve with real modules, which the mocked-helpers api tests can't show.
import { createVendorCatalogApi } from '@/modules/asset-management/api/vendor-catalog-api'
import { useVendorStore } from '../vendor/vendorStore'

describe('api <-> lookup store import cycle', () => {
  it('a real mutation api call clears the real store', async () => {
    setActivePinia(createPinia())
    const store = useVendorStore()
    store.records = { 1: { id: 1 } }

    await createVendorCatalogApi({ name: 'V' })

    expect(store.records).toEqual({})
  })
})

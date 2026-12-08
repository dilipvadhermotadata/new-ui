import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
  getCurrentUser: vi.fn(() => ({})),
}))

// Mock form store's API
const mockFetchForm = vi.fn().mockResolvedValue({})
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({})),
  useFormMethods: vi.fn(() => ({
    fetchForm: mockFetchForm,
  })),
}))

import { useCommonStoreApi } from '../useCommonStoreApi'

describe('useCommonStoreApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('returns a function', () => {
    const initCommonStoreApi = useCommonStoreApi()
    expect(typeof initCommonStoreApi).toBe('function')
  })

  it('calls fetchForm with Constants.USER when invoked', async () => {
    const initCommonStoreApi = useCommonStoreApi()
    await initCommonStoreApi()
    expect(mockFetchForm).toHaveBeenCalledWith('user')
  })
})

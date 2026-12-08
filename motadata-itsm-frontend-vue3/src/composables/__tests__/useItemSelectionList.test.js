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

// Mock APIs
vi.mock('@/modules/ticket/ticket-api', () => ({
  searchTicketsApi: vi.fn(),
}))
vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn(),
}))
vi.mock('@/modules/contracts/contracts-api', () => ({
  searchContractsApi: vi.fn(),
}))
vi.mock('@/modules/purchase/purchase-api', () => ({
  searchPurchasesApi: vi.fn(),
}))

// Mock store helpers
const mockFetchPage = vi.fn().mockResolvedValue({})
const mockFetchStatus = vi.fn().mockResolvedValue([])
const mockFetchPriorities = vi.fn().mockResolvedValue([])
const mockFetchContractTypes = vi.fn().mockResolvedValue([])
const mockFetchProjectTypes = vi.fn().mockResolvedValue([])

vi.mock('@/state/page/helpers', () => ({
  usePageMethods: vi.fn(() => ({ fetchPage: mockFetchPage })),
  usePageComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: vi.fn(() => ({ fetch: mockFetchStatus })),
  useStatusComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityMethods: vi.fn(() => ({ fetchPriorities: mockFetchPriorities })),
  usePriorityComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/contract-type', () => ({
  useContractTypeMethods: vi.fn(() => ({ fetchContractTypes: mockFetchContractTypes })),
}))
vi.mock('@/state/project-type', () => ({
  useProjectTypeMethods: vi.fn(() => ({ fetchProjectTypes: mockFetchProjectTypes })),
}))

import { useItemSelectionList } from '../useItemSelectionList'

describe('useItemSelectionList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('returns initModule function', () => {
    const { initModule } = useItemSelectionList()
    expect(typeof initModule).toBe('function')
  })

  it('returns early when no moduleName', async () => {
    const { initModule } = useItemSelectionList()
    await initModule()
    expect(mockFetchPage).not.toHaveBeenCalled()
  })

  it('always fetches page for any module', async () => {
    const { initModule } = useItemSelectionList()
    await initModule('request')
    expect(mockFetchPage).toHaveBeenCalledWith('request')
  })

  describe('ticket modules', () => {
    it.each(['request', 'problem', 'change', 'release'])(
      'fetches status and priorities for %s module',
      async (moduleName) => {
        const { initModule } = useItemSelectionList()
        await initModule(moduleName)

        expect(mockFetchPage).toHaveBeenCalledWith(moduleName)
        expect(mockFetchStatus).toHaveBeenCalledWith(moduleName)
        expect(mockFetchPriorities).toHaveBeenCalled()
      }
    )
  })

  describe('asset modules', () => {
    it.each(['asset', 'asset_hardware', 'asset_software', 'asset_non_it', 'asset_consumable', 'cmdb'])(
      'fetches status for %s module',
      async (moduleName) => {
        const { initModule } = useItemSelectionList()
        await initModule(moduleName)

        expect(mockFetchPage).toHaveBeenCalledWith(moduleName)
        expect(mockFetchStatus).toHaveBeenCalledWith(moduleName)
      }
    )

    it('does NOT fetch priorities for asset modules', async () => {
      const { initModule } = useItemSelectionList()
      await initModule('asset')
      expect(mockFetchPriorities).not.toHaveBeenCalled()
    })
  })

  describe('contract module', () => {
    it('fetches status, priorities, and contract types', async () => {
      const { initModule } = useItemSelectionList()
      await initModule('contract')

      expect(mockFetchPage).toHaveBeenCalledWith('contract')
      expect(mockFetchStatus).toHaveBeenCalledWith('contract')
      expect(mockFetchPriorities).toHaveBeenCalled()
      expect(mockFetchContractTypes).toHaveBeenCalled()
    })
  })

  describe('purchase module', () => {
    it('fetches status only', async () => {
      const { initModule } = useItemSelectionList()
      await initModule('purchase')

      expect(mockFetchPage).toHaveBeenCalledWith('purchase')
      expect(mockFetchStatus).toHaveBeenCalledWith('purchase')
      expect(mockFetchPriorities).not.toHaveBeenCalled()
    })
  })

  describe('project module', () => {
    it('fetches status, priorities, and project types', async () => {
      const { initModule } = useItemSelectionList()
      await initModule('project')

      expect(mockFetchPage).toHaveBeenCalledWith('project')
      expect(mockFetchStatus).toHaveBeenCalledWith('project')
      expect(mockFetchPriorities).toHaveBeenCalled()
      expect(mockFetchProjectTypes).toHaveBeenCalled()
    })
  })

  describe('unknown module', () => {
    it('only fetches page', async () => {
      const { initModule } = useItemSelectionList()
      await initModule('unknown_module')

      expect(mockFetchPage).toHaveBeenCalledWith('unknown_module')
      expect(mockFetchStatus).not.toHaveBeenCalled()
      expect(mockFetchPriorities).not.toHaveBeenCalled()
    })
  })
})

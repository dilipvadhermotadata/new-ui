import { describe, it, expect, vi, beforeEach } from 'vitest'

const { uiError } = vi.hoisted(() => ({ uiError: vi.fn() }))
vi.mock('@motadata/ui', () => ({ errorNotification: uiError, successToast: vi.fn() }))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
}))

// Wide mock — every store helper returns an object with all common method names
// stubbed as resolved promises. Lets us assert the composable's contract
// (returns shape, isFetching transitions, early-return guards) without
// requiring exact knowledge of each store's method signature.
// Proxy returns a vi.fn() resolving to [] for any property access.
// Lets us stub every store helper without enumerating method names.
const stub = () =>
  new Proxy(
    {},
    {
      get(_target, prop) {
        if (typeof prop === 'symbol') return undefined
        return vi.fn(() => Promise.resolve([]))
      },
    }
  )

vi.mock('@state/status/helpers', () => ({ useStatusMethods: () => stub() }))
const { priorityFetch } = vi.hoisted(() => ({ priorityFetch: { impl: null } }))
vi.mock('@state/priority/helpers', () => ({
  usePriorityMethods: () =>
    new Proxy(
      {},
      {
        get: (_t, prop) =>
          typeof prop === 'symbol'
            ? undefined
            : priorityFetch.impl || vi.fn(() => Promise.resolve([])),
      }
    ),
}))
vi.mock('@/state/urgency', () => ({ useUrgencyMethods: () => stub() }))
vi.mock('@state/impact/helpers', () => ({ useImpactMethods: () => stub() }))
vi.mock('@/state/category/helpers', () => ({ useCategoryMethods: () => stub() }))
vi.mock('@/state/location', () => ({ useLocationMethods: () => stub() }))
vi.mock('@/state/technician/helpers', () => ({ useTechnicianMethods: () => stub() }))
vi.mock('@/state/user-group', () => ({ useUserGroupMethods: () => stub() }))
vi.mock('@/state/department', () => ({ useDepartmentMethods: () => stub() }))
vi.mock('@/state/source', () => ({ useSourceMethods: () => stub() }))
vi.mock('@/state/asset-type', () => ({ useAssetTypeMethods: () => stub() }))
vi.mock('@/state/ci-type', () => ({ useCiTypeMethods: () => stub() }))
vi.mock('@/state/company/helpers', () => ({ useCompanyMethods: () => stub() }))
vi.mock('@state/business-service/helpers', () => ({ useBusinessServiceMethods: () => stub() }))
vi.mock('@state/risk-type/helpers', () => ({ useRiskTypeMethods: () => stub() }))
vi.mock('@state/change-type/helpers', () => ({ useChangeTypeMethods: () => stub() }))
vi.mock('@state/reason-type/helpers', () => ({ useReasonTypeMethods: () => stub() }))
vi.mock('@/state/task/helpers', () => ({ useTaskMethods: () => stub() }))

vi.mock('@constants', () => ({ default: { ASSET: 'asset' } }))

import { useWorkflowPickerDataLoader } from '../useWorkflowPickerDataLoader'

describe('useWorkflowPickerDataLoader', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('public contract', () => {
    it('returns ensurePickerData, ensurePickerDataForActions, and isFetching', () => {
      const result = useWorkflowPickerDataLoader()
      expect(typeof result.ensurePickerData).toBe('function')
      expect(typeof result.ensurePickerDataForActions).toBe('function')
      expect(result.isFetching).toBeDefined()
    })

    it('isFetching is a Vue ref starting at false', () => {
      const { isFetching } = useWorkflowPickerDataLoader()
      expect(isFetching.value).toBe(false)
    })
  })

  describe('ensurePickerData early-return guards', () => {
    it('returns early without throwing when inputTypes is null', async () => {
      const { ensurePickerData, isFetching } = useWorkflowPickerDataLoader()
      await ensurePickerData(null, 'request')
      expect(isFetching.value).toBe(false)
    })

    it('returns early without throwing when inputTypes is undefined', async () => {
      const { ensurePickerData, isFetching } = useWorkflowPickerDataLoader()
      await ensurePickerData(undefined, 'request')
      expect(isFetching.value).toBe(false)
    })

    it('returns early without throwing on empty inputTypes array', async () => {
      const { ensurePickerData, isFetching } = useWorkflowPickerDataLoader()
      await ensurePickerData([], 'request')
      expect(isFetching.value).toBe(false)
    })

    it('skips unknown inputType names without throwing', async () => {
      const { ensurePickerData, isFetching } = useWorkflowPickerDataLoader()
      await expect(ensurePickerData(['definitely_not_real'], 'request')).resolves.toBeUndefined()
      expect(isFetching.value).toBe(false)
    })
  })

  describe('isFetching transitions', () => {
    it('flips to false again after a fetch completes', async () => {
      const { ensurePickerData, isFetching } = useWorkflowPickerDataLoader()
      await ensurePickerData(['status', 'priority'], 'request')
      expect(isFetching.value).toBe(false)
    })
  })

  describe('ensurePickerDataForActions early-return guards', () => {
    it('returns early when actions is null', async () => {
      const { ensurePickerDataForActions } = useWorkflowPickerDataLoader()
      await expect(ensurePickerDataForActions(null, 'request')).resolves.toBeUndefined()
    })

    it('returns early when actions is undefined', async () => {
      const { ensurePickerDataForActions } = useWorkflowPickerDataLoader()
      await expect(ensurePickerDataForActions(undefined, 'request')).resolves.toBeUndefined()
    })

    it('returns early when actions is not an array', async () => {
      const { ensurePickerDataForActions } = useWorkflowPickerDataLoader()
      await expect(ensurePickerDataForActions({ x: 1 }, 'request')).resolves.toBeUndefined()
    })

    it('handles empty actions array without throwing', async () => {
      const { ensurePickerDataForActions, isFetching } = useWorkflowPickerDataLoader()
      await ensurePickerDataForActions([], 'request')
      expect(isFetching.value).toBe(false)
    })
  })

  describe('module normalization', () => {
    it('handles null/undefined moduleName without throwing', async () => {
      const { ensurePickerData } = useWorkflowPickerDataLoader()
      await expect(ensurePickerData(['priority'], null)).resolves.toBeUndefined()
      await expect(ensurePickerData(['priority'], undefined)).resolves.toBeUndefined()
    })

    it('accepts known module names without throwing', async () => {
      const { ensurePickerData } = useWorkflowPickerDataLoader()
      for (const m of ['request', 'problem', 'change', 'release', 'asset', 'task']) {
        await expect(ensurePickerData(['priority'], m)).resolves.toBeUndefined()
      }
    })
  })

  // ── 4d3cd21: a failed prefetch used to be swallowed, surfacing later as an
  //    inexplicably empty picker ───────────────────────────────────────────
  describe('prefetch failure surfacing', () => {
    beforeEach(() => {
      priorityFetch.impl = null
      uiError.mockClear()
    })

    it('tells the user when a prefetch fails', async () => {
      priorityFetch.impl = vi.fn(() => Promise.reject(new Error('backend down')))
      const { ensurePickerData } = useWorkflowPickerDataLoader()

      await ensurePickerData(['priority'], 'request')

      expect(uiError).toHaveBeenCalled()
    })

    it('still resolves rather than rejecting the whole batch', async () => {
      priorityFetch.impl = vi.fn(() => Promise.reject(new Error('backend down')))
      const { ensurePickerData } = useWorkflowPickerDataLoader()

      // callers await this without a guard, so one bad fetcher must not throw
      await expect(ensurePickerData(['priority'], 'change')).resolves.toBeUndefined()
    })

    it('stays quiet when every prefetch succeeds', async () => {
      const { ensurePickerData } = useWorkflowPickerDataLoader()

      await ensurePickerData(['priority'], 'problem')

      expect(uiError).not.toHaveBeenCalled()
    })
  })
})

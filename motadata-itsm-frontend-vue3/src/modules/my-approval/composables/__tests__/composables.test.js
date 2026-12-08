import { describe, it, expect, vi, beforeEach } from 'vitest'

// ── hoisted mocks ──
const mockInitTicketModule = vi.fn().mockResolvedValue(undefined)
const mockInitAssetModule = vi.fn().mockResolvedValue(undefined)
const mockInitCmdbModule = vi.fn().mockResolvedValue(undefined)
const mockInitPurchaseModule = vi.fn().mockResolvedValue(undefined)
const mockInitAssetManagement = vi.fn().mockResolvedValue(undefined)
const mockIsPortalLogin = { value: false }

// ── vi.mock calls ──
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    ASSET_FIELD_TRANSITION_HISTORY: 'asset_field_transition_history',
    CI_FIELD_TRANSITION_HISTORY: 'ci_field_transition_history',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    ASSET_MOVEMENT: 'asset_movement',
  },
}))

vi.mock('@/modules/ticket/composables/useInitTicketModule', () => ({
  useInitTicketModule: () => mockInitTicketModule,
}))

vi.mock('@/modules/asset/composables/useInitAssetModule', () => ({
  useInitAssetModule: () => mockInitAssetModule,
}))

vi.mock('@/modules/cmdb/composables/useInitCmdbModule', () => ({
  useInitCmdbModule: () => mockInitCmdbModule,
}))

vi.mock('@/modules/purchase/composables/useInitPurchaseModule', () => ({
  useInitPurchaseModule: () => mockInitPurchaseModule,
}))

vi.mock('@/modules/asset-management/composables/useInitAssetManagement', () => ({
  useInitAssetManagement: () => mockInitAssetManagement,
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: mockIsPortalLogin }),
}))

// ── import (after all vi.mock) ──
import { useInitMyApprovalModule } from '../useInitMyApprovalModule'

describe('useInitMyApprovalModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsPortalLogin.value = false
  })

  it('skips the gated asset form for portal approvers', async () => {
    mockIsPortalLogin.value = true
    const init = useInitMyApprovalModule()
    await init('cmdb')
    expect(mockInitAssetModule).toHaveBeenCalledWith('cmdb', false, { skipForm: true })
    expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: true })
  })

  it('returns a function', () => {
    const init = useInitMyApprovalModule()
    expect(typeof init).toBe('function')
  })

  it('returns an async function', () => {
    const init = useInitMyApprovalModule()
    const result = init('request')
    expect(result).toBeInstanceOf(Promise)
  })

  // Ticket modules
  it('initializes ticket module for REQUEST', async () => {
    const init = useInitMyApprovalModule()
    await init('request')
    expect(mockInitTicketModule).toHaveBeenCalledWith('request', false, {
      skipAssetLookups: false,
    })
    expect(mockInitAssetModule).not.toHaveBeenCalled()
    expect(mockInitPurchaseModule).not.toHaveBeenCalled()
  })

  it('initializes ticket module for PROBLEM', async () => {
    const init = useInitMyApprovalModule()
    await init('problem')
    expect(mockInitTicketModule).toHaveBeenCalledWith('problem', false, {
      skipAssetLookups: false,
    })
  })

  it('initializes ticket module for CHANGE', async () => {
    const init = useInitMyApprovalModule()
    await init('change')
    expect(mockInitTicketModule).toHaveBeenCalledWith('change', false, {
      skipAssetLookups: false,
    })
  })

  it('initializes ticket module for RELEASE', async () => {
    const init = useInitMyApprovalModule()
    await init('release')
    expect(mockInitTicketModule).toHaveBeenCalledWith('release', false, {
      skipAssetLookups: false,
    })
  })

  // Bug 51015: the portal change approval must not request asset/CMDB lookups
  it('skips asset/CMDB lookups for ticket approvals on the support portal', async () => {
    mockIsPortalLogin.value = true
    const init = useInitMyApprovalModule()
    await init('change')
    expect(mockInitTicketModule).toHaveBeenCalledWith('change', false, { skipAssetLookups: true })
  })

  // Asset modules
  it('initializes asset + CMDB modules for ASSET', async () => {
    const init = useInitMyApprovalModule()
    await init('asset')
    expect(mockInitAssetModule).toHaveBeenCalledWith('asset', false, { skipForm: false })
    expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: false })
    expect(mockInitTicketModule).not.toHaveBeenCalled()
  })

  it('initializes asset + CMDB modules for ASSET_HARDWARE', async () => {
    const init = useInitMyApprovalModule()
    await init('asset_hardware')
    expect(mockInitAssetModule).toHaveBeenCalledWith('asset_hardware', false, { skipForm: false })
    expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: false })
  })

  it('initializes asset + CMDB modules for ASSET_NON_IT', async () => {
    const init = useInitMyApprovalModule()
    await init('asset_non_it')
    expect(mockInitAssetModule).toHaveBeenCalledWith('asset_non_it', false, { skipForm: false })
    expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: false })
  })

  it('initializes asset + CMDB modules for ASSET_CONSUMABLE', async () => {
    const init = useInitMyApprovalModule()
    await init('asset_consumable')
    expect(mockInitAssetModule).toHaveBeenCalledWith('asset_consumable', false, { skipForm: false })
    expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: false })
  })

  it('initializes asset + CMDB modules for ASSET_FIELD_TRANSITION_HISTORY', async () => {
    const init = useInitMyApprovalModule()
    await init('asset_field_transition_history')
    expect(mockInitAssetModule).toHaveBeenCalledWith('asset_field_transition_history', false, {
      skipForm: false,
    })
    expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: false })
  })

  it('initializes asset + CMDB modules for CI_FIELD_TRANSITION_HISTORY', async () => {
    const init = useInitMyApprovalModule()
    await init('ci_field_transition_history')
    expect(mockInitAssetModule).toHaveBeenCalledWith('ci_field_transition_history', false, {
      skipForm: false,
    })
    expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: false })
  })

  it('initializes asset + CMDB modules for CMDB', async () => {
    const init = useInitMyApprovalModule()
    await init('cmdb')
    expect(mockInitAssetModule).toHaveBeenCalledWith('cmdb', false, { skipForm: false })
    expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: false })
  })

  // Purchase module
  it('initializes purchase module for PURCHASE', async () => {
    const init = useInitMyApprovalModule()
    await init('purchase')
    expect(mockInitPurchaseModule).toHaveBeenCalledWith('purchase', false)
    expect(mockInitTicketModule).not.toHaveBeenCalled()
    expect(mockInitAssetModule).not.toHaveBeenCalled()
  })

  // Asset movement module — TFS-41253: form must be fetched on approval page mount
  it('initializes asset-management for ASSET_MOVEMENT so custom fields render immediately', async () => {
    const init = useInitMyApprovalModule()
    await init('asset_movement')
    expect(mockInitAssetManagement).toHaveBeenCalledTimes(1)
    expect(mockInitTicketModule).not.toHaveBeenCalled()
    expect(mockInitAssetModule).not.toHaveBeenCalled()
    expect(mockInitPurchaseModule).not.toHaveBeenCalled()
  })

  // Unknown module
  it('does not call any init for unknown module', async () => {
    const init = useInitMyApprovalModule()
    await init('unknown_module')
    expect(mockInitTicketModule).not.toHaveBeenCalled()
    expect(mockInitAssetModule).not.toHaveBeenCalled()
    expect(mockInitCmdbModule).not.toHaveBeenCalled()
    expect(mockInitPurchaseModule).not.toHaveBeenCalled()
    expect(mockInitAssetManagement).not.toHaveBeenCalled()
  })

  // Ensure no cross-contamination between module types
  it('does not call asset init for ticket modules', async () => {
    const init = useInitMyApprovalModule()
    await init('request')
    expect(mockInitAssetModule).not.toHaveBeenCalled()
    expect(mockInitCmdbModule).not.toHaveBeenCalled()
  })

  it('does not call ticket init for asset modules', async () => {
    const init = useInitMyApprovalModule()
    await init('asset_hardware')
    expect(mockInitTicketModule).not.toHaveBeenCalled()
  })

  it('does not call ticket or asset init for purchase module', async () => {
    const init = useInitMyApprovalModule()
    await init('purchase')
    expect(mockInitTicketModule).not.toHaveBeenCalled()
    expect(mockInitAssetModule).not.toHaveBeenCalled()
    expect(mockInitCmdbModule).not.toHaveBeenCalled()
  })
})

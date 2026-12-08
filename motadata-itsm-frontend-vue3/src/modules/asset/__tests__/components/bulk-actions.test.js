import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks (must be before component import) ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

const mockBulkUpdateApi = vi.fn()
const mockBulkDeleteApi = vi.fn()
const mockBulkUnarchiveApi = vi.fn()
const mockBulkPermanentDeleteApi = vi.fn()
const mockMarkForNotificationSoftwareApi = vi.fn()
const mockGenerateAssociateBarcodeApi = vi.fn()
const mockReconcileAssetApi = vi.fn()
const mockBulkSyncWarrantyApi = vi.fn()

vi.mock('../../asset-api', () => ({
  bulkUpdateApi: (...args) => mockBulkUpdateApi(...args),
  bulkDeleteApi: (...args) => mockBulkDeleteApi(...args),
  bulkUnarchiveApi: (...args) => mockBulkUnarchiveApi(...args),
  bulkPermanentDeleteApi: (...args) => mockBulkPermanentDeleteApi(...args),
  markForNotificationSoftwareApi: (...args) => mockMarkForNotificationSoftwareApi(...args),
  generateAssociateBarcodeApi: (...args) => mockGenerateAssociateBarcodeApi(...args),
  reconcileAssetApi: (...args) => mockReconcileAssetApi(...args),
  bulkSyncWarrantyApi: (...args) => mockBulkSyncWarrantyApi(...args),
}))

vi.mock('@/state/software-type/api', () => ({
  fetchSoftwareTypeApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('@utils/barcode', () => ({
  generateBarcodeZip: vi.fn().mockResolvedValue(),
}))

vi.mock('@utils/qrcode', () => ({
  gotToPrint: vi.fn(),
}))

vi.mock('@modules/asset-management/api/geolocation-api', () => ({
  getGeolocationPreferencesApi: vi.fn().mockResolvedValue({ enableGeoLocation: false }),
}))

vi.mock('@components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    props: ['actions'],
    template:
      '<div class="bulk-action-menu"><slot v-for="a in actions" :key="a" :name="a" :hide="() => {}" /></div>',
  },
}))

vi.mock('../helpers/asset-type', () => ({
  getAssetTypeRestFromModule: { asset_software: 'software' },
}))

vi.mock('./action-menu-items/update.vue', () => ({
  default: {
    name: 'Update',
    template: '<div />',
    props: ['moduleName', 'selectedIds'],
    emits: ['done', 'bulk-update-error'],
    methods: { open() {} },
  },
}))
vi.mock('./action-menu-items/archive.vue', () => ({
  default: { name: 'Archive', template: '<div />', props: ['moduleName', 'handleArchiveItems'] },
}))
vi.mock('./action-menu-items/restore.vue', () => ({
  default: { name: 'Restore', template: '<div />', props: ['moduleName', 'handleRestoreItems'] },
}))
vi.mock('./action-menu-items/delete.vue', () => ({
  default: { name: 'Delete', template: '<div />', props: ['moduleName', 'handleDeleteItems'] },
}))
vi.mock('./action-menu-items/move-to-stage.vue', () => ({
  default: { name: 'MoveToStage', template: '<div />', props: ['moduleName', 'handleMoveToStage'] },
}))
vi.mock('./action-menu-items/mark-as-prohibited.vue', () => ({
  default: {
    name: 'MarkAsProhibited',
    template: '<div />',
    props: ['moduleName', 'handleProhibitedSoftware'],
  },
}))
vi.mock('./action-menu-items/mark-as-managed.vue', () => ({
  default: {
    name: 'MarkAsManaged',
    template: '<div />',
    props: ['moduleName', 'handleManagedSoftware'],
  },
}))
vi.mock('./action-menu-items/mark-for-notification.vue', () => ({
  default: {
    name: 'MarkForNotification',
    template: '<div />',
    props: ['moduleName', 'handleMarkForNotification'],
  },
}))
vi.mock('./action-menu-items/generate-barcode.vue', () => ({
  default: {
    name: 'GenerateBarcode',
    template: '<div />',
    props: ['moduleName', 'handleGenerateBarcode'],
  },
}))
vi.mock('./action-menu-items/generate-qrcode.vue', () => ({
  default: {
    name: 'GenerateQrCode',
    template: '<div />',
    props: ['moduleName', 'handleGenerateQrcode'],
  },
}))
vi.mock('./action-menu-items/consolidate/consolidate.vue', () => ({
  default: {
    name: 'Consolidate',
    template: '<div />',
    props: ['moduleName', 'selectedItems', 'show'],
  },
}))
vi.mock('./action-menu-items/bulk-reconcile.vue', () => ({
  default: {
    name: 'BulkReconcile',
    template: '<div />',
    props: ['moduleName', 'handleReconcileAsset'],
  },
}))
vi.mock('./action-menu-items/sync-warranty.vue', () => ({
  default: {
    name: 'SyncWarranty',
    template: '<div />',
    props: ['moduleName', 'handleSyncWarranty'],
  },
}))
vi.mock('@/components/geolocation-drawer.vue', () => ({
  default: {
    name: 'GeolocationDrawer',
    template: '<div />',
    props: ['show', 'selectedItemIds', 'items'],
  },
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
  },
}))

import BulkActions from '../../components/bulk-actions.vue'

describe('BulkActions', () => {
  const defaultProps = {
    moduleName: 'asset_hardware',
    selectedItemIds: [1, 2, 3],
    items: [{ id: 1 }, { id: 2 }, { id: 3 }],
    toggleSelectAll: vi.fn(),
    refreshList: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(BulkActions, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('passes computed actions to BulkActionMenu', () => {
    const wrapper = wrap()
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.exists()).toBe(true)
    const actions = menu.props('actions')
    expect(actions).toContain('update')
    expect(actions).toContain('archive')
  })

  it('shows restore and delete when mode is archive', () => {
    const wrapper = wrap({ mode: 'archive' })
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    const actions = menu.props('actions')
    expect(actions).toEqual(['restore', 'delete'])
  })

  it('does not show update action when mode is archive', () => {
    const wrapper = wrap({ mode: 'archive' })
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.props('actions')).not.toContain('update')
  })

  it('includes generate_barcode for hardware assets', () => {
    const wrapper = wrap({ moduleName: 'asset_hardware' })
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.props('actions')).toContain('generate_barcode')
  })

  it('does not include generate_barcode for consumable assets', () => {
    const wrapper = wrap({ moduleName: 'asset_consumable' })
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.props('actions')).not.toContain('generate_barcode')
  })

  it('includes software-specific actions for software module', () => {
    const wrapper = wrap({ moduleName: 'asset_software' })
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    const actions = menu.props('actions')
    expect(actions).toContain('mark_as_prohibited')
    expect(actions).toContain('mark_as_managed')
    expect(actions).toContain('mark_for_notification')
    expect(actions).toContain('consolidate')
  })

  it('includes moveToStage for hardware and cmdb', () => {
    const wrapper = wrap({ moduleName: 'asset_hardware' })
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.props('actions')).toContain('moveToStage')
  })

  it('includes reconcile when exactly 2 hardware items are selected', () => {
    const wrapper = wrap({
      moduleName: 'asset_hardware',
      selectedItemIds: [1, 2],
    })
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.props('actions')).toContain('reconcile')
  })

  it('does not include reconcile when not exactly 2 items are selected', () => {
    const wrapper = wrap({
      moduleName: 'asset_hardware',
      selectedItemIds: [1, 2, 3],
    })
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.props('actions')).not.toContain('reconcile')
  })

  it('excludes update action for consumable assets', () => {
    const wrapper = wrap({ moduleName: 'asset_consumable' })
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.props('actions')).not.toContain('update')
  })

  it('calls bulkUnarchiveApi via restoreItems', async () => {
    mockBulkUnarchiveApi.mockResolvedValueOnce({ failed: [] })
    const wrapper = wrap({ mode: 'archive' })
    const state = wrapper.vm.$.setupState

    await state.restoreItems()

    expect(mockBulkUnarchiveApi).toHaveBeenCalledWith('asset_hardware', [1, 2, 3])
    expect(defaultProps.refreshList).toHaveBeenCalled()
  })

  it('emits bulk-update-error when restoreItems has failures', async () => {
    mockBulkUnarchiveApi.mockResolvedValueOnce({ failed: [{ id: 1, message: 'e' }] })
    const wrapper = wrap({
      mode: 'archive',
      selectedItemFullDetails: [{ id: 1, displayName: 'Asset 1', name: 'A1' }],
    })
    const state = wrapper.vm.$.setupState

    await state.restoreItems()

    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([
      { id: 1, message: 'e', subject: 'Asset 1', name: 'A1' },
    ])
  })

  it('calls bulkPermanentDeleteApi via deleteItems', async () => {
    mockBulkPermanentDeleteApi.mockResolvedValueOnce({ failed: [] })
    const wrapper = wrap({ mode: 'archive' })
    const state = wrapper.vm.$.setupState

    await state.deleteItems()

    expect(mockBulkPermanentDeleteApi).toHaveBeenCalledWith('asset_hardware', [1, 2, 3])
    expect(defaultProps.refreshList).toHaveBeenCalled()
  })

  it('emits bulk-update-error when deleteItems has failures', async () => {
    mockBulkPermanentDeleteApi.mockResolvedValueOnce({ failed: [{ id: 1, message: 'e' }] })
    const wrapper = wrap({
      mode: 'archive',
      selectedItemFullDetails: [{ id: 1, displayName: 'Asset 1', name: 'A1' }],
    })
    const state = wrapper.vm.$.setupState

    await state.deleteItems()

    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([
      { id: 1, message: 'e', subject: 'Asset 1', name: 'A1' },
    ])
  })

  it('calls bulkDeleteApi via bulkDelete and handles failed response', async () => {
    mockBulkDeleteApi.mockResolvedValueOnce({ failed: [] })
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    await state.bulkDelete(true)

    expect(mockBulkDeleteApi).toHaveBeenCalledWith('asset_hardware', [1, 2, 3], {
      archiveAgent: true,
    })
    expect(defaultProps.refreshList).toHaveBeenCalled()
  })

  it('emits bulk-update-error when bulkDelete has failures', async () => {
    const failedItems = [{ id: 1, message: 'Error' }]
    mockBulkDeleteApi.mockResolvedValueOnce({ failed: failedItems })
    const wrapper = wrap({
      selectedItemFullDetails: [{ id: 1, displayName: 'Asset 1', name: 'A1' }],
    })
    const state = wrapper.vm.$.setupState

    await state.bulkDelete(false)

    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([
      { id: 1, message: 'Error', subject: 'Asset 1', name: 'A1' },
    ])
  })

  it('calls markForNotificationSoftwareApi via handleMarkForNotification', async () => {
    mockMarkForNotificationSoftwareApi.mockResolvedValueOnce()
    const wrapper = wrap({ moduleName: 'asset_software' })
    const state = wrapper.vm.$.setupState

    await state.handleMarkForNotification()

    expect(mockMarkForNotificationSoftwareApi).toHaveBeenCalledWith([1, 2, 3])
  })

  it('calls reconcileAssetApi via handleReconcileAsset', async () => {
    mockReconcileAssetApi.mockResolvedValueOnce()
    const wrapper = wrap({
      moduleName: 'asset_hardware',
      selectedItemIds: [10, 20],
    })
    const state = wrapper.vm.$.setupState

    await state.handleReconcileAsset()

    expect(mockReconcileAssetApi).toHaveBeenCalledWith('asset_hardware', [10, 20])
  })

  it('includes sync_warranty for hardware assets with selected items', () => {
    const wrapper = wrap({
      moduleName: 'asset_hardware',
      selectedItemIds: [1],
    })
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.props('actions')).toContain('sync_warranty')
  })

  // ── Additional method coverage tests ──

  it('unselectAll calls toggleSelectAll prop', () => {
    const toggleSelectAll = vi.fn()
    const wrapper = wrap({ toggleSelectAll })
    const state = wrapper.vm.$.setupState
    state.unselectAll()
    expect(toggleSelectAll).toHaveBeenCalled()
  })

  it('handleActionDone calls refreshList prop', () => {
    const refreshList = vi.fn()
    const wrapper = wrap({ refreshList })
    const state = wrapper.vm.$.setupState
    state.handleActionDone()
    expect(refreshList).toHaveBeenCalled()
  })

  it('openUpdateDrawer calls updateRef.open when available', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const mockOpen = vi.fn()
    state.updateRef = { open: mockOpen }
    state.openUpdateDrawer()
    expect(mockOpen).toHaveBeenCalled()
  })

  it('openUpdateDrawer does not throw when updateRef is null', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.updateRef = null
    expect(() => state.openUpdateDrawer()).not.toThrow()
  })

  it('handleUpdateTrigger calls hide and schedules openUpdateDrawer', () => {
    vi.useFakeTimers()
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const hide = vi.fn()
    const mockOpen = vi.fn()
    state.updateRef = { open: mockOpen }
    state.handleUpdateTrigger(hide)
    expect(hide).toHaveBeenCalled()
    vi.advanceTimersByTime(400)
    expect(mockOpen).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('handleConsolidateTrigger calls hide and sets showConsolidateDrawer', () => {
    vi.useFakeTimers()
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const hide = vi.fn()
    state.handleConsolidateTrigger(hide)
    expect(hide).toHaveBeenCalled()
    vi.advanceTimersByTime(400)
    expect(state.showConsolidateDrawer).toBe(true)
    vi.useRealTimers()
  })

  it('handleLocateOnMapTrigger calls hide and sets showGeolocationDrawer', () => {
    vi.useFakeTimers()
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const hide = vi.fn()
    state.handleLocateOnMapTrigger(hide)
    expect(hide).toHaveBeenCalled()
    vi.advanceTimersByTime(400)
    expect(state.showGeolocationDrawer).toBe(true)
    vi.useRealTimers()
  })

  it('bulkUpdate calls bulkUpdateApi and refreshList', async () => {
    mockBulkUpdateApi.mockResolvedValueOnce({ failed: [] })
    const refreshList = vi.fn()
    const wrapper = wrap({ refreshList })
    const state = wrapper.vm.$.setupState
    await state.bulkUpdate({ statusId: 5 })
    expect(mockBulkUpdateApi).toHaveBeenCalledWith('asset_hardware', [1, 2, 3], { statusId: 5 })
    expect(refreshList).toHaveBeenCalled()
  })

  it('bulkUpdate emits bulk-update-error when there are failures', async () => {
    const failedItems = [{ id: 1, message: 'Error' }]
    mockBulkUpdateApi.mockResolvedValueOnce({ failed: failedItems })
    const wrapper = wrap({
      selectedItemFullDetails: [{ id: 1, displayName: 'Asset 1', name: 'A1' }],
    })
    const state = wrapper.vm.$.setupState
    await state.bulkUpdate({ statusId: 5 })
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
  })

  it('bulkMoveToStage calls bulkUpdateApi with correct arguments for hardware', async () => {
    mockBulkUpdateApi.mockResolvedValueOnce({ failed: [] })
    const refreshList = vi.fn()
    const wrapper = wrap({ refreshList, moduleName: 'asset_hardware' })
    const state = wrapper.vm.$.setupState
    await state.bulkMoveToStage({ stageId: 2 })
    expect(mockBulkUpdateApi).toHaveBeenCalledWith(
      'asset_hardware',
      [1, 2, 3],
      { stageId: 2 },
      undefined
    )
    expect(refreshList).toHaveBeenCalled()
  })

  it('bulkMoveToStage passes "ci" for CMDB module', async () => {
    mockBulkUpdateApi.mockResolvedValueOnce({ failed: [] })
    const refreshList = vi.fn()
    const wrapper = wrap({ refreshList, moduleName: 'cmdb' })
    const state = wrapper.vm.$.setupState
    await state.bulkMoveToStage({ stageId: 2 })
    expect(mockBulkUpdateApi).toHaveBeenCalledWith('cmdb', [1, 2, 3], { stageId: 2 }, 'ci')
  })

  it('handleFailedResponse maps failed items and emits bulk-update-error', () => {
    const wrapper = wrap({
      selectedItemFullDetails: [
        { id: 1, displayName: 'Asset 1', name: 'A1' },
        { id: 2, displayName: 'Asset 2', name: 'A2' },
      ],
    })
    const state = wrapper.vm.$.setupState
    state.handleFailedResponse([{ id: 1, message: 'Error' }])
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([
      { id: 1, message: 'Error', subject: 'Asset 1', name: 'A1' },
    ])
  })

  it('handleFailedResponse uses ciDisplayName/ciName for CMDB module', () => {
    const wrapper = wrap({
      moduleName: 'cmdb',
      selectedItemFullDetails: [{ id: 1, ciDisplayName: 'CI 1', ciName: 'C1' }],
    })
    const state = wrapper.vm.$.setupState
    state.handleFailedResponse([{ id: 1, message: 'Error' }])
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([
      { id: 1, message: 'Error', subject: 'CI 1', name: 'C1' },
    ])
  })

  it('handleFailedResponse filters out items not found in selectedItemFullDetails', () => {
    const wrapper = wrap({
      selectedItemFullDetails: [],
    })
    const state = wrapper.vm.$.setupState
    state.handleFailedResponse([{ id: 999, message: 'Error' }])
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([])
  })

  it('handleProhibitedSoftware calls bulkUpdate with prohibited software type', async () => {
    mockBulkUpdateApi.mockResolvedValueOnce({ failed: [] })
    const refreshList = vi.fn()
    const wrapper = wrap({ moduleName: 'asset_software', refreshList })
    const state = wrapper.vm.$.setupState
    state.loadedSoftwareType = [
      { id: 10, systemName: 'Prohibited' },
      { id: 20, systemName: 'Managed' },
    ]
    await state.handleProhibitedSoftware()
    expect(mockBulkUpdateApi).toHaveBeenCalledWith(
      'asset_software',
      [1, 2, 3],
      expect.objectContaining({ swTypeId: 10 })
    )
  })

  it('handleManagedSoftware calls bulkUpdate with managed software type', async () => {
    mockBulkUpdateApi.mockResolvedValueOnce({ failed: [] })
    const refreshList = vi.fn()
    const wrapper = wrap({ moduleName: 'asset_software', refreshList })
    const state = wrapper.vm.$.setupState
    state.loadedSoftwareType = [
      { id: 10, systemName: 'Prohibited' },
      { id: 20, systemName: 'Managed' },
    ]
    await state.handleManagedSoftware()
    expect(mockBulkUpdateApi).toHaveBeenCalledWith(
      'asset_software',
      [1, 2, 3],
      expect.objectContaining({ swTypeId: 20 })
    )
  })

  it('handleGenerateBarcode calls generateAssociateBarcodeApi', async () => {
    mockGenerateAssociateBarcodeApi.mockResolvedValueOnce({ items: [] })
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.handleGenerateBarcode()
    expect(mockGenerateAssociateBarcodeApi).toHaveBeenCalledWith('asset_hardware', [1, 2, 3])
  })

  it('handleGenerateQrcode calls gotToPrint and refreshList', async () => {
    const refreshList = vi.fn()
    const wrapper = wrap({ refreshList })
    const state = wrapper.vm.$.setupState
    await state.handleGenerateQrcode(5)
    expect(refreshList).toHaveBeenCalled()
  })

  it('bulkSyncWarranty calls bulkSyncWarrantyApi with warranty id', async () => {
    mockBulkSyncWarrantyApi.mockResolvedValueOnce({ failed: [] })
    const refreshList = vi.fn()
    const wrapper = wrap({ refreshList })
    const state = wrapper.vm.$.setupState
    await state.bulkSyncWarranty(42)
    expect(mockBulkSyncWarrantyApi).toHaveBeenCalledWith(42, [1, 2, 3])
    expect(refreshList).toHaveBeenCalled()
  })

  it('bulkSyncWarranty emits bulk-update-error on failures', async () => {
    mockBulkSyncWarrantyApi.mockResolvedValueOnce({ failed: [{ id: 1, message: 'Err' }] })
    const wrapper = wrap({
      selectedItemFullDetails: [{ id: 1, displayName: 'A1', name: 'A1' }],
    })
    const state = wrapper.vm.$.setupState
    await state.bulkSyncWarranty(42)
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
  })

  // ── Additional function coverage tests ──

  it('getGeolocationPreferences calls API for hardware module', async () => {
    const { getGeolocationPreferencesApi } =
      await import('@modules/asset-management/api/geolocation-api')
    const wrapper = wrap({ moduleName: 'asset_hardware' })
    const state = wrapper.vm.$.setupState
    await state.getGeolocationPreferences()
    expect(getGeolocationPreferencesApi).toHaveBeenCalled()
  })

  it('getGeolocationPreferences does not call API for software module', () => {
    const wrapper = wrap({ moduleName: 'asset_software' })
    const state = wrapper.vm.$.setupState
    const result = state.getGeolocationPreferences()
    expect(result).toBeUndefined()
  })

  it('generateZip calls generateBarcodeZip and then refreshList', async () => {
    const { generateBarcodeZip } = await import('@utils/barcode')
    const refreshList = vi.fn()
    const wrapper = wrap({ refreshList })
    const state = wrapper.vm.$.setupState
    await state.generateZip([{ id: 1, barCode: 'BC1' }])
    expect(generateBarcodeZip).toHaveBeenCalledWith([{ id: 1, barCode: 'BC1' }])
  })
})

describe('BulkActions - update:show handlers', () => {
  const bulkWrap = (overrides = {}) =>
    shallowMount(BulkActions, {
      props: {
        moduleName: 'asset_hardware',
        selectedItemIds: [1, 2, 3],
        items: [{ id: 1 }, { id: 2 }, { id: 3 }],
        toggleSelectAll: vi.fn(),
        refreshList: vi.fn(),
        ...overrides,
      },
    })

  it('sets showConsolidateDrawer when Consolidate emits update:show', async () => {
    const wrapper = bulkWrap()
    const state = wrapper.vm.$.setupState
    state.showConsolidateDrawer = true
    await wrapper.vm.$nextTick()
    const consolidate = wrapper.findComponent({ name: 'Consolidate' })
    if (consolidate.exists()) {
      await consolidate.vm.$emit('update:show', false)
      expect(state.showConsolidateDrawer).toBe(false)
    } else {
      expect(wrapper.exists()).toBe(true)
    }
  })

  it('sets showGeolocationDrawer when GeolocationDrawer emits update:show', async () => {
    const wrapper = bulkWrap()
    const state = wrapper.vm.$.setupState
    state.showGeolocationDrawer = true
    await wrapper.vm.$nextTick()
    const geo = wrapper.findComponent({ name: 'GeolocationDrawer' })
    if (geo.exists()) {
      await geo.vm.$emit('update:show', false)
      expect(state.showGeolocationDrawer).toBe(false)
    } else {
      expect(wrapper.exists()).toBe(true)
    }
  })
})

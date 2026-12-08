import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn() },
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    ASSET: 'asset',
  },
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({}),
}))

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({ assetTypes: { value: [] } }),
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({ ciTypes: { value: [] } }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: { value: { qrCodeSupport: false } },
    myAllowedModules: { value: [] },
  }),
}))

vi.mock('@modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: vi.fn().mockReturnValue('asset'),
}))

vi.mock('@components/approval/approval-action.vue', () => ({
  default: { name: 'ApprovalAction', template: '<div />' },
}))

vi.mock('@utils/qrcode', () => ({
  gotToPrint: vi.fn(),
}))

vi.mock('@motadata/ui', () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

const mockEstablishRDPSessionApi = vi.fn().mockResolvedValue({ url: 'rdp://test' })
const mockSyncWarrantyApi = vi.fn().mockResolvedValue({})
const mockUpdateEoslDataApi = vi.fn().mockResolvedValue({})

vi.mock('@modules/asset/asset-api', () => ({
  establishRDPSessionApi: (...args) => mockEstablishRDPSessionApi(...args),
  syncWarrantyApi: (...args) => mockSyncWarrantyApi(...args),
  updateEoslDataApi: (...args) => mockUpdateEoslDataApi(...args),
}))

vi.mock('@modules/asset/components/action-menu-items/print.vue', () => ({
  default: { name: 'Print', template: '<div />' },
}))

vi.mock('@modules/asset/components/action-menu-items/archive.vue', () => ({
  default: { name: 'Archive', template: '<div />' },
}))

vi.mock('@modules/asset/components/action-menu-items/remote-desktop.vue', () => ({
  default: { name: 'RemoteDesktop', template: '<div />' },
}))

vi.mock('@modules/asset/components/action-menu-items/rdp-history.vue', () => ({
  default: { name: 'RdpHistory', template: '<div />' },
}))

vi.mock('@modules/asset/components/action-menu-items/change-barcode.vue', () => ({
  default: { name: 'ChangeBarcode', template: '<div />' },
}))

vi.mock('@modules/asset/components/action-menu-items/reconcile.vue', () => ({
  default: { name: 'ReconcileDrawer', template: '<div />' },
}))

vi.mock('@modules/asset/components/action-menu-items/used-by-history-drawer.vue', () => ({
  default: { name: 'UsedByHistoryDrawer', template: '<div />' },
}))

vi.mock('@modules/asset/components/action-menu-items/action-history-drawer.vue', () => ({
  default: { name: 'ActionHistoryDrawer', template: '<div />' },
}))

vi.mock('@modules/asset/components/action-menu-items/location-history-drawer.vue', () => ({
  default: { name: 'LocationHistoryDrawer', template: '<div />' },
}))

vi.mock('@components/transition/transition-drawer.vue', () => ({
  default: {
    name: 'TransitionDrawer',
    props: ['show', 'resource', 'resourceName', 'moduleName', 'type'],
    template: '<div />',
  },
}))

vi.mock('@modules/asset/components/action-menu-items/exclude-include-from-scan.vue', () => ({
  default: { name: 'ExcludeIncludeFromScan', template: '<div />' },
}))

vi.mock('@modules/asset/components/action-menu-items/scan-now.vue', () => ({
  default: { name: 'ScanNow', template: '<div />' },
}))

vi.mock('@modules/asset/components/action-menu-items/wake-up-now.vue', () => ({
  default: { name: 'WakeUpNow', template: '<div />' },
}))

vi.mock('@modules/asset/components/action-menu-items/run-variance-detection.vue', () => ({
  default: { name: 'RunVarianceDetection', template: '<div />' },
}))

vi.mock('@modules/asset/components/action-menu-items/generate-qrcode.vue', () => ({
  default: { name: 'GenerateQrCode', template: '<div />' },
}))

vi.mock('@modules/asset/components/action-menu-items/sync-warranty.vue', () => ({
  default: { name: 'SyncWarranty', template: '<div />' },
}))

vi.mock('@modules/asset/components/action-menu-items/system-action.vue', () => ({
  default: { name: 'SystemAction', template: '<div />' },
}))

vi.mock('@modules/asset/helpers/asset', () => ({
  COMPUTER_PROPERTY_GROUP: 'computer',
  MOBILE_DEVICE_PROPERTY_GROUP: 'mobile_device',
}))

vi.mock('@modules/asset/helpers/asset-type', () => ({
  isAvailableRDP: vi.fn().mockReturnValue(false),
  getAssetTypeSystemName: {
    asset_hardware: 'asset_hardware',
    chromebook_laptop: 'chromebook_laptop',
  },
}))

vi.mock('@data/recursive', () => ({
  findValueObject: vi.fn().mockReturnValue(null),
  findValuePath: vi.fn().mockReturnValue([]),
  flattenRecursive: vi.fn().mockReturnValue([]),
}))

import ActionMenu from '../../components/action-menu.vue'

describe('ActionMenu', () => {
  let wrapper

  const defaultProps = {
    moduleName: 'asset_hardware',
    asset: {
      id: 101,
      name: 'Test Asset',
      assetTypeId: 1,
      origin: 'purchase',
      inReview: false,
      ciInReview: false,
      excludedFromScan: false,
      barCode: null,
      ipAddress: null,
      agentActiveStatus: null,
    },
    assetConfigInfo: {
      property: ['computer'],
      discoveryDeviceProtocol: 'wmi',
    },
    disabled: false,
  }

  const createWrapper = (props = {}) => {
    return shallowMount(ActionMenu, {
      props: { ...defaultProps, ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(wrapper.vm.$options.name).toBe('ActionMenu')
  })

  it('renders FlotoActionMenuWrapper', () => {
    const wrapper2 = wrapper.findComponent({ name: 'FlotoActionMenuWrapper' })
    expect(wrapper2.exists()).toBe(true)
  })

  it('renders MDropdown when not disabled', () => {
    const dropdown = wrapper.findComponent({ name: 'MDropdown' })
    expect(dropdown.exists()).toBe(true)
  })

  it('does not render MDropdown when disabled', () => {
    wrapper = createWrapper({ disabled: true })
    const dropdown = wrapper.findComponent({ name: 'MDropdown' })
    expect(dropdown.exists()).toBe(false)
  })

  it('dropdownOpen is false initially', () => {
    expect(wrapper.vm.dropdownOpen).toBe(false)
  })

  it('showVarianceDetection is false initially', () => {
    expect(wrapper.vm.showVarianceDetection).toBe(false)
  })

  it('showApprovalDrawer is false initially', () => {
    expect(wrapper.vm.showApprovalDrawer).toBe(false)
  })

  it('showUsedByHistoryDrawer is false initially', () => {
    expect(wrapper.vm.showUsedByHistoryDrawer).toBe(false)
  })

  it('showLocationHistoryDrawer is false initially', () => {
    expect(wrapper.vm.showLocationHistoryDrawer).toBe(false)
  })

  it('showRdpHistoryDrawer is false initially', () => {
    expect(wrapper.vm.showRdpHistoryDrawer).toBe(false)
  })

  it('showReconcileDrawer is false initially', () => {
    expect(wrapper.vm.showReconcileDrawer).toBe(false)
  })

  it('showActionHistoryDrawer is false initially', () => {
    expect(wrapper.vm.showActionHistoryDrawer).toBe(false)
  })

  it('showStatusTransitionDrawer is false initially', () => {
    expect(wrapper.vm.showStatusTransitionDrawer).toBe(false)
  })

  it('renders only the status TransitionDrawer', () => {
    const types = wrapper
      .findAllComponents({ name: 'TransitionDrawer' })
      .map((d) => d.props('type'))
    expect(types).toEqual(['status'])
  })

  it('passes asset.name as resourceName to TransitionDrawer for non-CMDB modules', () => {
    const transitionDrawer = wrapper.findComponent({ name: 'TransitionDrawer' })
    expect(transitionDrawer.props('resourceName')).toBe('Test Asset')
    expect(transitionDrawer.props('moduleName')).toBe('asset_hardware')
  })

  it('offers the status transition for every asset type, consumables included', () => {
    wrapper = createWrapper({ moduleName: 'asset_consumable' })
    const transitionDrawer = wrapper.findComponent({ name: 'TransitionDrawer' })
    expect(transitionDrawer.exists()).toBe(true)
    expect(transitionDrawer.props('moduleName')).toBe('asset_consumable')
  })

  it('passes asset.ciName as resourceName to TransitionDrawer for CMDB', () => {
    wrapper = createWrapper({
      moduleName: 'cmdb',
      asset: { ...defaultProps.asset, ciName: 'CI-1' },
    })
    const transitionDrawer = wrapper.findComponent({ name: 'TransitionDrawer' })
    expect(transitionDrawer.props('resourceName')).toBe('CI-1')
  })

  it('hide() sets dropdownOpen to false', () => {
    wrapper.vm.dropdownOpen = true
    wrapper.vm.hide()
    expect(wrapper.vm.dropdownOpen).toBe(false)
  })

  it('handleDropdownVisibleChange updates dropdownOpen', () => {
    wrapper.vm.handleDropdownVisibleChange(true)
    expect(wrapper.vm.dropdownOpen).toBe(true)
    wrapper.vm.handleDropdownVisibleChange(false)
    expect(wrapper.vm.dropdownOpen).toBe(false)
  })

  it('openApprovalDrawer sets showApprovalDrawer to true', () => {
    wrapper.vm.openApprovalDrawer()
    expect(wrapper.vm.showApprovalDrawer).toBe(true)
  })

  it('handleApprovalDone closes approval drawer and emits approval-changed', () => {
    wrapper.vm.showApprovalDrawer = true
    wrapper.vm.handleApprovalDone()
    expect(wrapper.vm.showApprovalDrawer).toBe(false)
    expect(wrapper.emitted('approval-changed')).toBeTruthy()
  })

  it('handleVarianceDetection emits variance-detection', () => {
    wrapper.vm.handleVarianceDetection()
    expect(wrapper.emitted('variance-detection')).toBeTruthy()
  })

  it('handleArchive emits archive with data', () => {
    wrapper.vm.handleArchive({ archiveAgent: true })
    expect(wrapper.emitted('archive')).toBeTruthy()
    expect(wrapper.emitted('archive')[0]).toEqual([{ archiveAgent: true }])
  })

  it('handleExcludeIncludeAction emits update with toggled excludedFromScan', () => {
    wrapper.vm.handleExcludeIncludeAction()
    expect(wrapper.emitted('update')).toBeTruthy()
    expect(wrapper.emitted('update')[0]).toEqual([{ excludedFromScan: true }])
  })

  it('handleMenuClick calls hide and then the callback', () => {
    wrapper.vm.dropdownOpen = true
    const fn = vi.fn()
    wrapper.vm.handleMenuClick(fn)
    expect(wrapper.vm.dropdownOpen).toBe(false)
    expect(fn).toHaveBeenCalled()
  })

  it('handleMenuClick handles undefined fn safely', () => {
    expect(() => wrapper.vm.handleMenuClick(undefined)).not.toThrow()
  })

  it('hasCreateApprovalPermission returns false when no permissions', () => {
    expect(wrapper.vm.hasCreateApprovalPermission).toBe(false)
  })

  it('allowAskForApproval returns true for asset_hardware module', () => {
    expect(wrapper.vm.allowAskForApproval).toBe(true)
  })

  it('allowAskForApproval returns false for disabled state', () => {
    wrapper = createWrapper({ disabled: true })
    expect(wrapper.vm.allowAskForApproval).toBe(false)
  })

  it('allowAskForApproval returns false for asset_software module', () => {
    wrapper = createWrapper({ moduleName: 'asset_software' })
    expect(wrapper.vm.allowAskForApproval).toBe(false)
  })

  it('isChromeBook computed returns falsy when type is not chromebook', () => {
    expect(wrapper.vm.isChromeBook).toBeFalsy()
  })

  it('handleGenerateQrcode calls gotToPrint and returns resolved promise', async () => {
    const { gotToPrint } = await import('@utils/qrcode')
    const result = await wrapper.vm.handleGenerateQrcode(5)
    expect(gotToPrint).toHaveBeenCalledWith({
      assetIds: [101],
      moduleName: 'asset_hardware',
      templateId: 5,
    })
    expect(result).toBeUndefined()
  })

  it('handleSyncWarranty calls syncWarrantyApi', async () => {
    await wrapper.vm.handleSyncWarranty(10)
    expect(mockSyncWarrantyApi).toHaveBeenCalledWith(10, 101)
  })

  it('systemActions contains expected actions', () => {
    const actions = wrapper.vm.systemActions
    const actionNames = actions.map((a) => a.action)
    expect(actionNames).toContain('lock')
    // Bug 41929: backend verb is `restart`, not `reboot`. The reboot entry now
    // sends `restart` to the API (label is kept as "reboot" via labelKey).
    expect(actionNames).toContain('restart')
    expect(actionNames).not.toContain('reboot')
    expect(actionNames).toContain('shutdown')
    expect(actionNames).toContain('sleep')
  })

  it('reboot system action uses `reboot` label key for display (Bug 41929)', () => {
    const actions = wrapper.vm.systemActions
    const restartEntry = actions.find((a) => a.action === 'restart')
    expect(restartEntry).toBeDefined()
    expect(restartEntry.label).toBe('reboot')
    expect(restartEntry.icon).toBe('undo')
  })

  it('registers Bus.on for variance detection on mount', async () => {
    const Bus = (await import('@utils/emitter')).default
    expect(Bus.on).toHaveBeenCalledWith('asset:run-variance-detection', expect.any(Function))
  })

  it('getCITypeSystemNameById returns empty string when not found', () => {
    expect(wrapper.vm.getCITypeSystemNameById(999)).toBe('')
  })

  // ── Section headings, mirroring ticket's grouped menu ──

  const state = (w) => w.vm.$.setupState

  it('groups a hardware asset into every section the reference shows', () => {
    const w = createWrapper({
      asset: { ...defaultProps.asset, origin: 'agent', agentActiveStatus: 'active' },
    })
    const st = state(w)
    expect(st.hasActionsGroup).toBe(true)
    expect(st.hasPowerGroup).toBe(true)
    expect(st.hasHistoryGroup).toBe(true)
    expect(st.hasRecordGroup).toBe(true)
    // Remote is RDP alone; this fixture has no remote desktop available.
    // Exclude-from-scan is a scan setting and sits under Actions.
    expect(st.hasRemoteGroup).toBe(false)
    expect(st.showExcludeFromScan).toBe(true)
    expect(st.showPowerSeparator).toBe(true)
    expect(st.showRecordSeparator).toBe(true)
  })

  it('hides the Power section when the asset has no agent', () => {
    const st = state(
      createWrapper({ assetConfigInfo: { property: [], discoveryDeviceProtocol: 'snmp' } })
    )
    expect(st.showSystemActions).toBe(false)
    expect(st.showWakeUpNow).toBe(false)
    expect(st.hasPowerGroup).toBe(false)
    expect(st.showPowerSeparator).toBe(false)
  })

  it('drops the History section for a software asset and keeps status transition', () => {
    const w = createWrapper({
      moduleName: 'asset_software',
      assetConfigInfo: { property: [], discoveryDeviceProtocol: undefined },
    })
    const st = state(w)
    expect(st.hasHistoryGroup).toBe(false)
    expect(st.showHistorySeparator).toBe(false)
    // Workflow carries no flag — status transition is offered for every asset,
    // so the group renders unconditionally and only its separator is derived:
    // it shows here because Actions precedes it, and Record follows it.
    expect(st.hasWorkflowGroup).toBeUndefined()
    expect(st.hasActionsGroup).toBe(true)
    expect(st.showWorkflowSeparator).toBe(true)
    expect(st.showRecordSeparator).toBe(st.hasRecordGroup)
  })

  it('never opens the menu with a separator when the first sections are empty', () => {
    const st = state(
      createWrapper({
        moduleName: 'asset_consumable',
        asset: { ...defaultProps.asset, inReview: true },
        assetConfigInfo: { property: [], discoveryDeviceProtocol: undefined },
      })
    )
    expect(st.hasActionsGroup).toBe(false)
    expect(st.hasPowerGroup).toBe(false)
    expect(st.hasRemoteGroup).toBe(false)
    expect(st.hasHistoryGroup).toBe(false)
    expect(st.showWorkflowSeparator).toBe(false)
    expect(st.hasRecordGroup).toBe(false)
  })
})

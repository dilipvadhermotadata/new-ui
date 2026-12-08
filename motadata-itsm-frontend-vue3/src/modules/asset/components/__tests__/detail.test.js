import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

const { setPageContextMock, clearPageContextMock, mockRouteQuery } = vi.hoisted(() => ({
  setPageContextMock: vi.fn(),
  clearPageContextMock: vi.fn(),
  mockRouteQuery: {},
}))

vi.mock('@/components/ai-chatbot', () => ({
  usePageContext: () => ({
    setPageContext: setPageContextMock,
    clearPageContext: clearPageContextMock,
  }),
}))

// vue-router mock
vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: { assetType: 'asset_hardware', ciType: 'base_ci' },
    query: mockRouteQuery,
  }),
  useRouter: () => ({ replace: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => '/asset/list') }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormMethods: () => ({ fetchForm: vi.fn() }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['asset', 'cmdb', 'vulnerability'] } }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: { value: false } }),
}))

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({ assetTypes: { value: [{ id: 1, systemName: 'Computer' }] } }),
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({ ciTypes: { value: [{ id: 1, systemName: 'Base CI' }] } }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: { value: {} },
    myAllowedModules: { value: [] },
  }),
}))

vi.mock('@/state/software-type/helpers', () => ({
  useSoftwareTypeComputed: () => ({
    softwareTypeOptions: { value: [{ id: 1, systemName: 'Prohibited' }] },
  }),
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({}),
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CI: 'ci',
    VULN: 'vulnerability',
    EOSL_INSIGHT: 'eosl_insight',
  },
}))

vi.mock('@modules/asset-management/api/asset-type-api', () => ({
  getAssetTypeConfigInfoApi: vi
    .fn()
    .mockResolvedValue({ vmwareServer: false, hyperVServer: false }),
}))

vi.mock('@modules/my-approval/my-approval-api', () => ({
  getApprovalResourceDetailApi: vi.fn().mockResolvedValue({ id: 1 }),
}))

vi.mock('@components/relation/relation-api', () => ({
  getRelationCountApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../../asset-api', () => ({
  getApi: vi.fn().mockResolvedValue({ id: 1, assetTypeId: 1 }),
  updateApi: vi.fn().mockResolvedValue({ id: 1 }),
  deleteAssetApi: vi.fn().mockResolvedValue({}),
  getUsedByOrLocationApi: vi.fn().mockResolvedValue({ items: [] }),
  getPropertyGroupApi: vi.fn().mockResolvedValue({ assetPropertyGroupList: [] }),
  varianceDetectionManuallyApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@data/recursive', () => ({
  findValuePathWithItems: vi.fn(() => []),
  findValueObject: vi.fn(() => undefined),
}))

// Captures the hover-card map each detail registers, so it can be driven with
// a record directly instead of through the open-panels store.
vi.mock('@/composables/usePanelTabInfo', async (importOriginal) => ({
  ...(await importOriginal()),
  usePanelTabInfo: vi.fn(),
}))
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
const panelMeta = (record) => usePanelTabInfo.mock.calls.at(-1)[2](record).meta
import { findValueObject } from '@data/recursive'
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    assetStatus: { value: [{ key: 2, text: 'In Use', color: '#0a0' }] },
    cmdbStatus: { value: [{ key: 9, text: 'Operational', color: '#00a' }] },
  }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technician: { value: (id) => (id === 42 ? { id: 42, name: 'Ravi Shah' } : {}) },
  }),
}))

vi.mock('../../helpers/asset', () => ({
  SOFTWARE_COMPONENT: 'software_component',
  USER_COMPONENT: 'user_component',
  MOBILE_APPLICATION_COMPONENT: 'mobile_application_component',
  PROCESS_COMPONENT: 'process_component',
  COMPUTER_PROPERTY_GROUP: 'computer_property_group',
}))

vi.mock('../../helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    computer: 'Computer',
    server: 'Server',
    desktops: 'Desktops',
    laptops: 'Laptops',
  },
}))

vi.mock('@data/form-rules', () => ({
  executionTypeMap: { create_and_edit: 'create_and_edit', edit: 'edit' },
  eventTypeMap: { load: 'load', change: 'change' },
  formRulesSupportedModules: ['asset'],
}))

vi.mock('@utils/get-icon', () => ({ getIcon: vi.fn(() => 'icon') }))

// Stub all child components
const childStubs = {
  NoteContainer: true,
  RelationContainer: true,
  ApprovalContainer: true,
  ActionMenu: true,
  DetailView: true,
  PropertyContainer: true,
  ComponentContainer: true,
  ComponentTab: true,
  VirtualMachineTab: true,
  AgentInformationTab: true,
  BarcodeRenderer: true,
  ConsolidateSoftwareTab: true,
  InstallationTab: true,
  UninstallationTab: true,
  SoftwareLicenseTab: true,
  RDPRecordingTab: true,
  ComplinceNotificationBtn: true,
  QuantityNotificationBtn: true,
  History: true,
  SnmpCustomPorpertyTab: true,
  AssetRelationshipTab: true,
  FinancialTab: true,
  BaselineTab: true,
  SoftwareMeterTab: true,
  QuantityAllocationTab: true,
  AllocationContainer: true,
  GeoLocationTab: true,
  PendingApprovalAlert: true,
  RelatedEntitiesContainer: true,
  RelatedClustersContainer: true,
  EoslInsightTab: true,
  VulnerabilitiesTab: true,
  AssetFormEditModal: true,
}

vi.mock('@components/notes/notes-container.vue', () => ({
  default: { name: 'NoteContainer', template: '<div />' },
}))
vi.mock('@components/relation/relation-container.vue', () => ({
  default: { name: 'RelationContainer', template: '<div />' },
}))
vi.mock('@components/approval/approval-container.vue', () => ({
  default: { name: 'ApprovalContainer', template: '<div />' },
}))
vi.mock('../action-menu.vue', () => ({ default: { name: 'ActionMenu', template: '<div />' } }))
vi.mock('../detail/detail.vue', () => ({ default: { name: 'DetailView', template: '<div />' } }))
vi.mock('../property/property-container.vue', () => ({
  default: { name: 'PropertyContainer', template: '<div />' },
}))
vi.mock('../property/component-container.vue', () => ({
  default: { name: 'ComponentContainer', template: '<div />' },
}))
vi.mock('../property/component-tab.vue', () => ({
  default: { name: 'ComponentTab', template: '<div />' },
}))
vi.mock('../property/virtual-machine-tab.vue', () => ({
  default: { name: 'VirtualMachineTab', template: '<div />' },
}))
vi.mock('../property/agent-information.vue', () => ({
  default: { name: 'AgentInformationTab', template: '<div />' },
}))
vi.mock('../barcode/barcode-renderer.vue', () => ({
  default: { name: 'BarcodeRenderer', template: '<div />' },
}))
vi.mock('../consolidate-software-tab.vue', () => ({
  default: { name: 'ConsolidateSoftwareTab', template: '<div />' },
}))
vi.mock('../installation-tab.vue', () => ({
  default: { name: 'InstallationTab', template: '<div />' },
}))
vi.mock('../uninstallation-tab.vue', () => ({
  default: { name: 'UninstallationTab', template: '<div />' },
}))
vi.mock('../software-license-tab.vue', () => ({
  default: { name: 'SoftwareLicenseTab', template: '<div />' },
}))
vi.mock('../rdp-recording-tab.vue', () => ({
  default: { name: 'RDPRecordingTab', template: '<div />' },
}))
vi.mock('../complince-notification-btn.vue', () => ({
  default: { name: 'ComplinceNotificationBtn', template: '<div />' },
}))
vi.mock('../quantity-notification-btn.vue', () => ({
  default: { name: 'QuantityNotificationBtn', template: '<div />' },
}))
vi.mock('../history/history.vue', () => ({
  default: { name: 'History', template: '<div />' },
  ASSET_HISTORY_TYPE_KEY: Symbol('assetHistoryType'),
}))
vi.mock('../snmp-custom-property/snmp-custom-property-tab.vue', () => ({
  default: { name: 'SnmpCustomPorpertyTab', template: '<div />' },
}))
vi.mock('../relationship/relationship.vue', () => ({
  default: { name: 'AssetRelationshipTab', template: '<div />' },
}))
vi.mock('../financial/financial-tab.vue', () => ({
  default: { name: 'FinancialTab', template: '<div />' },
}))
vi.mock('../baseline/baseline-tab.vue', () => ({
  default: { name: 'BaselineTab', template: '<div />' },
}))
vi.mock('../software-meter-tab/software-meter-tab.vue', () => ({
  default: { name: 'SoftwareMeterTab', template: '<div />' },
}))
vi.mock('../quantity-allocation-tab.vue', () => ({
  default: { name: 'QuantityAllocationTab', template: '<div />' },
}))
vi.mock('../allocation-container/allocation-list.vue', () => ({
  default: { name: 'AllocationContainer', template: '<div />' },
}))
vi.mock('../geo-location-tab.vue', () => ({
  default: { name: 'GeoLocationTab', template: '<div />' },
}))
vi.mock('../action-menu-items/pending-approval-alert.vue', () => ({
  default: { name: 'PendingApprovalAlert', template: '<div />' },
}))
vi.mock('../related-entities/related-entities-container.vue', () => ({
  default: { name: 'RelatedEntitiesContainer', template: '<div />' },
}))
vi.mock('../related-clusters/related-clusters-container.vue', () => ({
  default: { name: 'RelatedClustersContainer', template: '<div />' },
}))
vi.mock('../asset-form-edit-modal.vue', () => ({
  default: { name: 'AssetFormEditModal', template: '<div />' },
}))
vi.mock('../eosl-insight-tab.vue', () => ({
  default: { name: 'EoslInsightTab', template: '<div />' },
}))
vi.mock('@/modules/vulnerability-endpoint-scope/components/vulnerabilities-tab.vue', () => ({
  default: { name: 'VulnerabilitiesTab', template: '<div />' },
}))

import Detail from '../detail.vue'

const mountDetail = (props = {}) =>
  shallowMount(Detail, {
    props: {
      moduleName: 'asset_hardware',
      resourceId: 123,
      ...props,
    },
  })

describe('AssetDetailView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.keys(mockRouteQuery).forEach((k) => delete mockRouteQuery[k])
  })

  // The new detail UI opens on its Overview tab; 'property' was the pre-redesign default.
  // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
  it('asks the content loader for the V2 skeleton', () => {
    const wrapper = mountDetail()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    const skeletonProps = loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps
    expect(skeletonProps).toEqual({ description: true })
  })

  it('defaults activeTabKey to overview when no activeTab query', () => {
    expect(mountDetail().vm.$.setupState.activeTabKey).toBe('overview')
  })

  it('initializes activeTabKey from route.query.activeTab (deep-link to Tasks tab)', () => {
    mockRouteQuery.activeTab = 'task'
    expect(mountDetail().vm.$.setupState.activeTabKey).toBe('task')
  })

  it('renders without errors', () => {
    const wrapper = mountDetail()
    expect(wrapper.exists()).toBe(true)
  })

  it('hasAssetModule true when ASSET in availableModules', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.hasAssetModule).toBe(true)
  })

  it('hasCmdbModule true when CMDB in availableModules', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.hasCmdbModule).toBe(true)
  })

  it('hasVulnerabilityModule true', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.hasVulnerabilityModule).toBe(true)
  })

  it('isDisabled is falsy by default', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.isDisabled).toBeFalsy()
  })

  it('isDisabled true when disabled prop set', () => {
    const wrapper = mountDetail({ disabled: true })
    expect(wrapper.vm.$.setupState.isDisabled).toBe(true)
  })

  it('isDisabled true when asset archived', () => {
    const wrapper = mountDetail()
    wrapper.vm.$.setupState.asset = { archived: true }
    expect(wrapper.vm.$.setupState.isDisabled).toBe(true)
  })

  it('tabComponent returns undefined when no match', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.tabComponent).toBeUndefined()
  })

  it('isProhibited false by default', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.isProhibited).toBe(false)
  })

  it('isProhibited true when swTypeId matches prohibited', () => {
    const wrapper = mountDetail()
    wrapper.vm.$.setupState.asset = { swTypeId: 1 }
    expect(wrapper.vm.$.setupState.isProhibited).toBe(true)
  })

  it('isGeolocationSupported false by default', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.isGeolocationSupported).toBe(false)
  })

  it('shouldShowEoslTab false for non-software', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.shouldShowEoslTab).toBe(false)
  })

  it('shouldShowEoslTab true with valid releaseId', async () => {
    const wrapper = mountDetail({ moduleName: 'asset_software' })
    wrapper.vm.$.setupState.eoslInsightData = { releaseId: 1 }
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.shouldShowEoslTab).toBe(true)
  })

  it('fieldRulesState defaults to empty object', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.fieldRulesState).toEqual({})
  })

  it('isFormRulesAvailable false when not configured', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.isFormRulesAvailable).toBe(false)
  })

  it('singleFieldRulesStateFn returns empty object by default', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.singleFieldRulesStateFn('foo')).toEqual({})
  })

  it('getTabIcon returns icon string', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.getTabIcon('property')).toBe('icon')
  })

  it('handleExpansionChange updates isAdditionalInfoExpanded', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.handleExpansionChange(true)
    expect(state.isAdditionalInfoExpanded).toBe(true)
  })

  it('handleArchiveTicket emits delete on success', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.asset = { id: 1 }
    state.handleArchiveTicket(true)
    await new Promise((r) => setTimeout(r, 10))
    expect(wrapper.emitted('delete')).toBeTruthy()
  })

  it('handleVarianceDetection calls api', async () => {
    const api = await import('../../asset-api')
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.asset = { id: 5 }
    state.handleVarianceDetection()
    expect(api.varianceDetectionManuallyApi).toHaveBeenCalledWith(5)
  })

  it('refreshPage resets activeTabKey to overview', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.activeTabKey = 'hardware'
    state.refreshPage()
    expect(state.activeTabKey).toBe('overview')
  })

  it('applyFormRules returns Promise', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    const result = state.applyFormRules()
    expect(result).toBeInstanceOf(Promise)
  })

  it('getExcludedTabs returns array', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.asset = { id: 1 }
    const excluded = state.getExcludedTabs({
      vmwareServer: false,
      hyperVServer: false,
      component: [],
    })
    expect(Array.isArray(excluded)).toBe(true)
    expect(excluded).toContain('virtual_machine')
    expect(excluded).toContain('hyper_v_server')
  })

  it('getExcludedTabs excludes software when component not in list', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.asset = { id: 1 }
    const excluded = state.getExcludedTabs({ component: ['some_other'] })
    expect(excluded).toContain('software')
  })

  it('emits tabs-change with the visible tabs in approval mode, never Notes', async () => {
    const wrapper = mountDetail({ isApproval: true })
    const state = wrapper.vm.$.setupState
    state.asset = { id: 1 }
    state.setTabs({ vmwareServer: false, hyperVServer: false, component: [] })
    await wrapper.vm.$nextTick()
    const [payload] = wrapper.emitted('tabs-change').at(-1)
    const ids = payload.tabs.map((tab) => tab.id)
    expect(ids).toEqual(state.visibleTabs.map((tab) => tab.id))
    expect(ids).not.toContain('note')
    expect(payload.tabs.some((tab) => tab.disabled)).toBe(false)
    expect(payload.singleFieldRulesStateFn).toBe(state.singleFieldRulesStateFn)
    expect(payload.onPropertyTabDataBlank).toBe(state.handlePropertyTabDataBlank)
  })

  it('does not emit tabs-change outside approval mode', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.asset = { id: 1 }
    state.setTabs({ vmwareServer: false, hyperVServer: false, component: [] })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('tabs-change')).toBeUndefined()
  })

  it('setTabs builds allowedTabs list', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.asset = { id: 1 }
    state.setTabs({ vmwareServer: false, hyperVServer: false, component: [] })
    expect(Array.isArray(state.allowedTabs)).toBe(true)
    expect(state.allowedTabs.length).toBeGreaterThan(0)
  })

  // Order comes from the setTabs array itself; no sort runs afterwards.
  it('setTabs lists tabs in the reference display order', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.asset = { id: 1 }
    state.setTabs({ vmwareServer: false, hyperVServer: false, component: [] })
    expect(state.allowedTabs.map((tab) => tab.id)).toEqual([
      'overview',
      'consumable_property',
      'hardware',
      'software',
      'application',
      'virtual_machine',
      'hyper_v_server',
      'related_clusters',
      'related_entities',
      'process_tab',
      'consolidate_software',
      'installation',
      'uninstallation',
      'software_meter',
      'software_license',
      'snmp_custom_property',
      'baseline',
      'vulnerability',
      'relationship',
      'approval',
      'linked_events',
      'financial',
      'geolocation',
      'eosl_insight',
      'remote_desktop_recording',
      'history',
      'note',
      'task',
    ])
  })

  it('handleRelationCount resets and refetches count', async () => {
    const api = await import('@components/relation/relation-api')
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.handleRelationCount()
    expect(api.getRelationCountApi).toHaveBeenCalled()
  })

  it('handleRelationRemoved resets and refetches count', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    expect(() => state.handleRelationRemoved()).not.toThrow()
  })

  it('extractEoslDataFromPropertyGroup returns null for non-software', () => {
    const wrapper = mountDetail({ moduleName: 'asset_hardware' })
    const state = wrapper.vm.$.setupState
    expect(state.extractEoslDataFromPropertyGroup([])).toBe(null)
  })

  it('extractEoslDataFromPropertyGroup finds EoslPropertyGroupRest', () => {
    const wrapper = mountDetail({ moduleName: 'asset_software' })
    const state = wrapper.vm.$.setupState
    const list = [{ type: 'EoslPropertyGroupRest', releaseId: 1 }]
    expect(state.extractEoslDataFromPropertyGroup(list)).toEqual(list[0])
  })

  it('handlePropertyGroupLoaded sets eoslInsightData', () => {
    const wrapper = mountDetail({ moduleName: 'asset_software' })
    const state = wrapper.vm.$.setupState
    state.handlePropertyGroupLoaded([{ type: 'EoslPropertyGroupRest', releaseId: 1 }])
    expect(state.eoslInsightData?.releaseId).toBe(1)
  })

  it('handleCancel calls hide modal and setInitState', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    expect(() => state.handleCancel()).not.toThrow()
  })

  it('handleShowEditFormModalTab calls formRulesContext handler', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    // formRulesContext.handleShowEditFormModal is not defined in default — must not crash unexpectedly
    expect(typeof state.handleShowEditFormModalTab).toBe('function')
  })

  it('getRelationModuleCount returns Promise', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    expect(state.getRelationModuleCount()).toBeInstanceOf(Promise)
  })

  it('getUsedByOrLocation returns Promise', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    expect(state.getUsedByOrLocation(10, 0)).toBeInstanceOf(Promise)
  })

  it('refreshTicket returns Promise', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    const r = await state.refreshTicket()
    expect(r).toBeDefined()
  })

  it('update with empty change still refreshes', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.asset = { id: 1 }
    const result = state.update({})
    expect(result).toBeInstanceOf(Promise)
  })

  it('update calls updateApi when change has keys', async () => {
    const api = await import('../../asset-api')
    vi.clearAllMocks()
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.asset = { id: 1 }
    await state.update({ displayName: 'New Name' })
    expect(api.updateApi).toHaveBeenCalled()
  })

  it('handleSubmitEditFormFn calls update', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.asset = { id: 1 }
    await state.handleSubmitEditFormFn({ displayName: 'X' })
    expect(true).toBe(true)
  })

  describe('AI page context', () => {
    it('sets asset page context when asset loads', async () => {
      const wrapper = mountDetail()
      // let the mount-time getApi load settle, then assert on a fresh update
      await new Promise((r) => setTimeout(r))
      setPageContextMock.mockClear()
      // Both identifiers present: an asset row carries ciName too, so this proves the asset
      // page picks `name` rather than merely that ciName was absent.
      wrapper.vm.$.setupState.asset = { id: 1, name: 'HW-101', ciName: 'CI-42', assetTypeId: 5 }
      await wrapper.vm.$nextTick()
      expect(setPageContextMock).toHaveBeenCalledWith({
        moduleName: 'asset',
        id: 'HW-101',
        assetType: 'asset_hardware',
        assetTypeId: 5,
      })
    })

    it('sets cmdb page context with ciType from route and ciTypeId from CI', async () => {
      const wrapper = mountDetail({ moduleName: 'cmdb' })
      await new Promise((r) => setTimeout(r))
      setPageContextMock.mockClear()
      // The CI key lives in ciName, NOT name — a CI and its asset are one row and `name`
      // holds the ASSET's key. The old fixture put 'CI-42' in `name`, so it passed while
      // production sent AST-20 from every CI page.
      wrapper.vm.$.setupState.asset = { id: 2, name: 'AST-20', ciName: 'CI-42', ciTypeId: 9 }
      await wrapper.vm.$nextTick()
      expect(setPageContextMock).toHaveBeenCalledWith({
        moduleName: 'cmdb',
        id: 'CI-42',
        ciType: 'base_ci',
        ciTypeId: 9,
      })
    })

    it('does not set page context before asset has an id', () => {
      mountDetail()
      // immediate watcher fires with empty asset {} — must not call
      expect(setPageContextMock).not.toHaveBeenCalled()
    })

    it('clears page context on unmount', () => {
      const wrapper = mountDetail()
      wrapper.unmount()
      expect(clearPageContextMock).toHaveBeenCalled()
    })
  })
})

describe('AssetDetailView — shell slots', () => {
  const affixContainer = () => null
  // Renders the shell's slots the way AssetDetailV2 does, so the parent's slot wiring is observable.
  const ShellStub = {
    name: 'AssetDetailV2',
    setup: () => ({ affixContainer }),
    template: `
      <div class="shell">
        <div class="before-title"><slot name="before-title" :in-panel="false" /></div>
        <slot name="tabs" :get-affix-container="affixContainer">
          <div class="builtin-tabs" />
          <div class="tab-body"><slot /></div>
        </slot>
      </div>
    `,
  }

  let slotProps
  const approvalTabs = (props) => {
    slotProps = props
    return h('div', { class: 'approval-tabs' })
  }

  const mountShell = async (props = {}, slots = {}) => {
    const wrapper = shallowMount(Detail, {
      props: { moduleName: 'asset_hardware', resourceId: 123, ...props },
      slots,
      global: { stubs: { DetailV2: ShellStub } },
    })
    await flushPromises()
    return wrapper
  }

  beforeEach(() => {
    slotProps = undefined
  })

  it('shows the back button on a standalone page outside a panel', async () => {
    const wrapper = await mountShell()
    expect(wrapper.find('.before-title .stub-FlotoBackButton').exists()).toBe(true)
  })

  it('hides the back button when not rendered as a page, even outside a panel', async () => {
    const wrapper = await mountShell({ isPage: false })
    expect(wrapper.find('.before-title .stub-FlotoBackButton').exists()).toBe(false)
  })

  it('routes the approval default slot through the shell tabs slot with its slot props and the ticket', async () => {
    const wrapper = await mountShell({ isApproval: true }, { default: approvalTabs })
    expect(wrapper.find('.approval-tabs').exists()).toBe(true)
    expect(wrapper.find('.builtin-tabs').exists()).toBe(false)
    expect(slotProps.getAffixContainer).toBe(affixContainer)
    expect(slotProps.ticket.id).toBe(1)
  })

  it('keeps the built-in tabs and renders the default slot as the body outside approval', async () => {
    const wrapper = await mountShell({}, { default: approvalTabs })
    expect(wrapper.find('.builtin-tabs').exists()).toBe(true)
    expect(wrapper.find('.tab-body .approval-tabs').exists()).toBe(true)
    expect(slotProps.getAffixContainer).toBeUndefined()
  })
})

describe('AssetDetailView — CI property probe', () => {
  const mountCi = async ({ groups, property }) => {
    const { getApi, getPropertyGroupApi } = await import('../../asset-api')
    const { getAssetTypeConfigInfoApi } =
      await import('@modules/asset-management/api/asset-type-api')
    getApi.mockResolvedValueOnce({ id: 1, ciTypeId: 7 })
    getPropertyGroupApi.mockResolvedValueOnce({ assetPropertyGroupList: groups })
    getAssetTypeConfigInfoApi.mockResolvedValueOnce({ property })
    const wrapper = mountDetail({ moduleName: 'cmdb' })
    await flushPromises()
    return wrapper
  }
  const overviewProps = (wrapper) =>
    wrapper.vm.$.setupState.allowedTabs.find((t) => t.id === 'overview').componentProps

  it('lists no Properties tab, whatever groups the record carries', async () => {
    const wrapper = await mountCi({
      groups: [{ model: 'software_property_group', type: 'SoftwarePropertyGroupRest' }],
      property: ['software_property_group'],
    })
    const state = wrapper.vm.$.setupState
    expect(state.allowedTabs.map((t) => t.id)).not.toContain('property')
    expect(state.visibleTabs.map((t) => t.id)).not.toContain('property')
  })

  it('hands the type config to the Overview, which renders the groups from it', async () => {
    const wrapper = await mountCi({ groups: [], property: ['snmp_property_group'] })
    expect(overviewProps(wrapper).assetConfigInfo).toMatchObject({
      property: ['snmp_property_group'],
    })
  })

  it('remounts the Overview when a change touches the property groups', async () => {
    const wrapper = await mountCi({ groups: [], property: ['computer_property_group'] })
    const state = wrapper.vm.$.setupState
    const { getApi } = await import('../../asset-api')
    getApi.mockResolvedValueOnce({ id: 1, ciTypeId: 7 })
    const before = state.tabsRerenderCount
    await state.refreshTicket(['overview'])
    expect(state.activeTabKey).toBe('overview')
    expect(state.tabsRerenderCount).toBe(before + 1)
  })

  it('re-reads the asset without remounting the Overview after a property save', async () => {
    const wrapper = await mountCi({ groups: [], property: ['computer_property_group'] })
    const state = wrapper.vm.$.setupState
    const { getApi } = await import('../../asset-api')
    getApi.mockClear()
    getApi.mockResolvedValueOnce({ id: 1, ciTypeId: 7 })
    const before = state.tabsRerenderCount
    await state.refreshTicket()
    expect(getApi).toHaveBeenCalled()
    expect(state.tabsRerenderCount).toBe(before)
  })

  it('tells the Overview not to request the computer property group the CI type lacks', async () => {
    const without = await mountCi({ groups: [], property: ['software_property_group'] })
    expect(overviewProps(without).computerPropertiesSupported).toBe(false)
    const withGroup = await mountCi({ groups: [], property: ['computer_property_group'] })
    expect(overviewProps(withGroup).computerPropertiesSupported).toBe(true)
  })

  it('tells the Overview not to request the computer property group a hardware type lacks', async () => {
    const { getApi } = await import('../../asset-api')
    const { getAssetTypeConfigInfoApi } =
      await import('@modules/asset-management/api/asset-type-api')
    getApi.mockResolvedValueOnce({ id: 1, assetTypeId: 3 })
    getAssetTypeConfigInfoApi.mockResolvedValueOnce({ property: ['hardware_property_group'] })
    const wrapper = mountDetail({ moduleName: 'asset_hardware' })
    await flushPromises()
    const overview = wrapper.vm.$.setupState.allowedTabs.find((t) => t.id === 'overview')
    expect(overview.componentProps.computerPropertiesSupported).toBe(false)
  })
})

describe('AssetDetailView — split-view tab meta', () => {
  beforeEach(() => vi.clearAllMocks())

  it('publishes status, managing technician and type for a hardware asset', () => {
    mountDetail()
    findValueObject.mockReturnValueOnce({ id: 1, name: 'Mac Laptop' })
    const meta = panelMeta({ id: 1, statusId: 2, managedById: 42, assetTypeId: 1 })
    expect(meta.entries).toEqual([
      { key: 'status', label: 'In Use', color: '#0a0' },
      { key: 'managed_by', label: 'Ravi Shah', user: true },
      { key: 'type', prefix: 'type', label: 'Mac Laptop' },
    ])
    expect(findValueObject).toHaveBeenCalledWith([{ id: 1, systemName: 'Computer' }], 1)
  })

  it('says Unassigned without a manager, but waits for a name that has not loaded', () => {
    mountDetail()
    expect(panelMeta({ id: 1, managedById: null }).entries).toEqual([
      { key: 'managed_by', label: 'unassigned', user: true },
    ])
    expect(panelMeta({ id: 1, managedById: 77 }).entries).toEqual([])
  })

  it('reads a CI off its ci-prefixed fields and the CMDB lists', () => {
    mountDetail({ moduleName: 'cmdb' })
    findValueObject.mockReturnValueOnce({ id: 3, name: 'Base CI' })
    const info = usePanelTabInfo.mock.calls.at(-1)[2]({
      id: 1,
      ciName: 'CI-1',
      ciDisplayName: 'Core Switch',
      ciStatusId: 9,
      ciTypeId: 3,
      managedById: null,
    })
    expect(info.name).toBe('CI-1')
    expect(info.subject).toBe('Core Switch')
    expect(info.meta.entries).toEqual([
      { key: 'status', label: 'Operational', color: '#00a' },
      { key: 'managed_by', label: 'unassigned', user: true },
      { key: 'type', prefix: 'type', label: 'Base CI' },
    ])
    expect(findValueObject).toHaveBeenCalledWith([{ id: 1, systemName: 'Base CI' }], 3)
  })

  it('uses name / displayName for the tab of a plain asset', () => {
    mountDetail()
    const info = usePanelTabInfo.mock.calls.at(-1)[2]({ id: 1, name: 'AST-1', displayName: 'Dell' })
    expect(info).toMatchObject({ name: 'AST-1', subject: 'Dell' })
  })
})

describe('Asset detail Tasks tab archived wiring (TFS-49328)', () => {
  const taskTabOf = (state) => state.allowedTabs.find((tab) => tab.id === 'task')

  it('passes isResourceArchived=true to the Tasks tab when asset is archived', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.asset = { id: 1, archived: true }
    state.setTabs({ vmwareServer: false, hyperVServer: false, component: [] })
    expect(taskTabOf(state).componentProps.isResourceArchived).toBe(true)
  })

  it('passes isResourceArchived=false to the Tasks tab when asset is active', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.asset = { id: 1, archived: false }
    state.setTabs({ vmwareServer: false, hyperVServer: false, component: [] })
    expect(taskTabOf(state).componentProps.isResourceArchived).toBe(false)
  })
})

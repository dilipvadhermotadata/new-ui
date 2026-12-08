import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h as vh, nextTick } from 'vue'

const h = vi.hoisted(() => ({
  asset: {},
  configInfo: {},
  modules: ['asset', 'cmdb', 'vulnerability'],
  tenantPrefs: {},
  allowed: [],
  softwareTypes: [],
  customRules: {},
  canViewTask: true,
  portal: false,
  relationCount: {},
  approvals: { items: [] },
  usedBy: { items: [] },
  query: {},
  routeParams: { assetType: 'asset_hardware', ciType: 'base_ci' },
  pendingPanelTab: undefined,
  replace: null,
  statusUnused: null,
}))

vi.mock('@/components/ai-chatbot', () => ({
  usePageContext: () => ({ setPageContext: vi.fn(), clearPageContext: vi.fn() }),
}))
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: h.routeParams, query: h.query }),
  useRouter: () => ({ replace: (...a) => h.replace(...a) }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/composables/useOpenPanels', () => ({
  useOpenPanels: () => ({ consumePendingPanelTab: vi.fn(() => h.pendingPanelTab) }),
}))
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({ canViewTask: vi.fn(() => h.canViewTask) }),
}))
vi.mock('@/composables/usePanelTabInfo', () => ({ usePanelTabInfo: vi.fn() }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, a, o) => ({ name: `${m}-list`, params: o?.params })),
  }),
}))
const formMethods = vi.hoisted(() => ({ fetchForm: vi.fn() }))
vi.mock('@/state/form/helpers', () => ({ useFormMethods: () => formMethods }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: {
      get value() {
        return h.modules
      },
    },
  }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: {
      get value() {
        return h.portal
      },
    },
  }),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({
    assetTypes: {
      value: [
        { id: 1, systemName: 'Computer', name: 'Computer' },
        { id: 2, systemName: 'Printer', name: 'Printer' },
      ],
    },
  }),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({
    ciTypes: {
      value: [
        { id: 50, systemName: 'Server' },
        { id: 51, systemName: 'Router' },
      ],
    },
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: {
      get value() {
        return h.tenantPrefs
      },
    },
    myAllowedModules: {
      get value() {
        return h.allowed
      },
    },
  }),
}))
vi.mock('@/state/software-type/helpers', () => ({
  useSoftwareTypeComputed: () => ({
    softwareTypeOptions: {
      get value() {
        return h.softwareTypes
      },
    },
  }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    get asset_hardwareAskForApproval() {
      return { value: h.customRules.asset_hardware }
    },
    get asset_softwareAskForApproval() {
      return { value: h.customRules.asset_software }
    },
  }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({ assetStatus: { value: [] }, cmdbStatus: { value: [] } }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technician: { value: () => ({}) } }),
}))
vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    CI: 'ci',
    VULN: 'vulnerability',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    EOSL_INSIGHT: 'eosl_insight',
  },
}))

const api = vi.hoisted(() => ({
  getApi: vi.fn(),
  updateApi: vi.fn(),
  deleteAssetApi: vi.fn(),
  getUsedByOrLocationApi: vi.fn(),
  getPropertyGroupApi: vi.fn(),
  varianceDetectionManuallyApi: vi.fn(),
  getConfig: vi.fn(),
  getApproval: vi.fn(),
  getResourceApprovals: vi.fn(),
  getRelationCount: vi.fn(),
}))
vi.mock('../../asset-api', () => ({
  getApi: (...a) => api.getApi(...a),
  updateApi: (...a) => api.updateApi(...a),
  deleteAssetApi: (...a) => api.deleteAssetApi(...a),
  getUsedByOrLocationApi: (...a) => api.getUsedByOrLocationApi(...a),
  getPropertyGroupApi: (...a) => api.getPropertyGroupApi(...a),
  varianceDetectionManuallyApi: (...a) => api.varianceDetectionManuallyApi(...a),
}))
vi.mock('@modules/asset-management/api/asset-type-api', () => ({
  getAssetTypeConfigInfoApi: (...a) => api.getConfig(...a),
}))
vi.mock('@modules/my-approval/my-approval-api', () => ({
  getApprovalResourceDetailApi: (...a) => api.getApproval(...a),
}))
vi.mock('@components/approval/approval-api', () => ({
  getResourceApprovalsApi: (...a) => api.getResourceApprovals(...a),
}))
vi.mock('@components/relation/relation-api', () => ({
  getRelationCountApi: (...a) => api.getRelationCount(...a),
}))

vi.mock('../../helpers/asset', () => ({
  SOFTWARE_COMPONENT: 'software_component',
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
vi.mock('@utils/get-icon', () => ({ getIcon: vi.fn((id) => `icon-${id}`) }))

vi.mock('../history/history.vue', () => ({
  default: { name: 'History', template: '<div />' },
  ASSET_HISTORY_TYPE_KEY: Symbol('assetHistoryType'),
}))
vi.mock('../overview/overview-tab.vue', () => ({
  default: { name: 'OverviewTab', template: '<div />' },
}))
vi.mock('@components/notes/notes-container.vue', () => ({
  default: { name: 'NoteContainer', props: ['disabled', 'resourceId'], template: '<div />' },
}))
vi.mock('@components/task/task-container.vue', () => ({
  default: {
    name: 'TaskContainer',
    props: ['disabled', 'parentInStage', 'resourceId', 'moduleName'],
    template: '<div />',
  },
}))
vi.mock('@components/relation/relation-container.vue', () => ({
  default: {
    name: 'RelationContainer',
    props: ['moduleName', 'subModuleName'],
    emits: ['relation-added', 'relation-removed', 'refresh', 'refresh-page', 'navigate-tab'],
    template: '<div />',
  },
}))
vi.mock('@components/approval/approval-container.vue', () => ({
  default: { name: 'ApprovalContainer', template: '<div />' },
}))
vi.mock('../action-menu.vue', () => ({ default: { name: 'ActionMenu', template: '<div />' } }))
vi.mock('../property/component-container.vue', () => ({
  default: { name: 'ComponentContainer', template: '<div />' },
}))
vi.mock('../property/component-tab.vue', () => ({
  default: { name: 'ComponentTab', template: '<div />' },
}))
vi.mock('../property/virtual-machine-tab.vue', () => ({
  default: { name: 'VirtualMachineTab', template: '<div />' },
}))
vi.mock('../barcode/barcode-renderer.vue', () => ({
  default: { name: 'BarcodeRenderer', template: '<div />' },
}))
vi.mock('../qr-code-renderer.vue', () => ({
  default: { name: 'QrCodeRenderer', template: '<div />' },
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
vi.mock('../overview/geolocation-card.vue', () => ({
  default: { name: 'GeolocationCard', template: '<div />' },
}))
vi.mock('../complince-notification-btn.vue', () => ({
  default: { name: 'ComplinceNotificationBtn', template: '<div />' },
}))
vi.mock('../quantity-notification-btn.vue', () => ({
  default: { name: 'QuantityNotificationBtn', template: '<div />' },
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

const shellRef = { reset: null }
const ShellStub = {
  name: 'DetailV2',
  props: [
    'disabled',
    'resource',
    'isApproval',
    'approval',
    'eoslData',
    'moduleName',
    'updateApi',
    'singleFieldRulesStateFn',
    'tabs',
    'getTabIcon',
    'pendingApprovalCount',
    'activeTabKey',
  ],
  emits: ['update:activeTabKey', 'edit-property-tab', 'relation-added'],
  setup(_, { slots, expose }) {
    const reset = vi.fn()
    shellRef.reset = reset
    expose({ resetScrollPosition: reset })
    return () =>
      vh('div', { class: 'shell' }, [
        vh('div', { class: 'codes' }, slots.codes?.()),
        vh('div', { class: 'actions' }, slots.actions?.()),
        vh(
          'div',
          { class: 'tabs' },
          slots.tabs ? slots.tabs({}) : vh('div', { class: 'body' }, slots.default?.())
        ),
      ])
  },
}
const TooltipStub = { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' }
const ButtonStub = {
  name: 'MButton',
  emits: ['click'],
  template: '<button class="btn" @click="$emit(\'click\')"><slot /></button>',
}

const rulesCtx = (over = {}) => ({
  fieldRulesState: {},
  isFormRuleQualified: vi.fn(() => false),
  applyFormRules: vi.fn(() => Promise.resolve()),
  showEditFormModal: false,
  updatedResource: {},
  handleHideEditFormModal: vi.fn(),
  handleShowEditFormModal: vi.fn(),
  setInitState: vi.fn(),
  hasAssetFormRules: false,
  ...over,
})

const mountDetail = async (props = {}, { rules, slots } = {}) => {
  const w = shallowMount(Detail, {
    props: { moduleName: 'asset_hardware', resourceId: 1, ...props },
    slots,
    global: {
      stubs: { DetailV2: ShellStub, MTooltip: TooltipStub, MButton: ButtonStub },
      provide: rules ? { formRulesContext: rules } : {},
    },
  })
  await flushPromises()
  return w
}

const st = (w) => w.vm.$.setupState
const shell = (w) => w.findComponent({ name: 'DetailV2' })
const tabIds = (w) =>
  shell(w)
    .props('tabs')
    .map((t) => t.id)
const tabById = (w, id) => st(w).allowedTabs.find((t) => t.id === id)

beforeEach(() => {
  vi.clearAllMocks()
  h.asset = { id: 1, assetTypeId: 2, name: 'A', displayName: 'A' }
  h.configInfo = {}
  h.modules = ['asset', 'cmdb', 'vulnerability']
  h.tenantPrefs = {}
  h.allowed = []
  h.softwareTypes = []
  h.customRules = {}
  h.canViewTask = true
  h.portal = false
  h.relationCount = {}
  h.approvals = { items: [] }
  h.usedBy = { items: [] }
  h.query = {}
  h.routeParams = { assetType: 'asset_hardware', ciType: 'base_ci' }
  h.pendingPanelTab = undefined
  h.replace = vi.fn()
  api.getApi.mockImplementation(async () => ({ ...h.asset }))
  api.updateApi.mockImplementation(async (_m, payload) => ({ ...payload }))
  api.deleteAssetApi.mockResolvedValue({})
  api.getUsedByOrLocationApi.mockImplementation(async () => h.usedBy)
  api.getPropertyGroupApi.mockResolvedValue({ assetPropertyGroupList: [] })
  api.varianceDetectionManuallyApi.mockResolvedValue({})
  api.getConfig.mockImplementation(async () => ({ ...h.configInfo }))
  api.getApproval.mockImplementation(async () => ({ ...h.asset }))
  api.getResourceApprovals.mockImplementation(async () => h.approvals)
  api.getRelationCount.mockImplementation(async () => h.relationCount)
})

describe('AssetDetailView — tab visibility', () => {
  const fullInfo = {
    vmwareServer: true,
    hyperVServer: true,
    component: ['software_component', 'process_component', 'mobile_application_component'],
    listOfRelatedEntities: ['clusters_tab', 'host_tab'],
    discoveryDeviceProtocol: 'snmp',
    property: ['computer_property_group'],
  }

  it('shows only the always-available tabs for a bare hardware asset', async () => {
    const w = await mountDetail()
    expect(tabIds(w)).toEqual(['overview', 'relationship', 'financial', 'history', 'task'])
  })

  it('shows every hardware tab the asset and type support', async () => {
    h.asset = {
      id: 1,
      assetTypeId: 1,
      approvalStatus: 'pending',
      softwareLicenseId: 4,
      rdpRecordingExists: true,
      vulnCoverageEnabled: true,
    }
    h.allowed = ['asset.can_view_geo_location']
    h.configInfo = { ...fullInfo, geoLocationSupported: true }
    const w = await mountDetail()
    expect(tabIds(w)).toEqual([
      'overview',
      'hardware',
      'software',
      'application',
      'virtual_machine',
      'hyper_v_server',
      'related_clusters',
      'related_entities',
      'process_tab',
      'software_license',
      'snmp_custom_property',
      'baseline',
      'vulnerability',
      'relationship',
      'approval',
      'financial',
      'geolocation',
      'remote_desktop_recording',
      'history',
      'task',
    ])
  })

  it.each([
    ['software', ['software_component'], ['software'], ['application', 'process_tab']],
    ['application', ['mobile_application_component'], ['application'], ['software', 'process_tab']],
    ['process', ['process_component'], ['process_tab'], ['software', 'application']],
  ])('component list %s controls only its own tab', async (_n, component, shown, hidden) => {
    h.configInfo = { component }
    const ids = tabIds(await mountDetail())
    shown.forEach((id) => expect(ids).toContain(id))
    hidden.forEach((id) => expect(ids).not.toContain(id))
    expect(ids).toContain('hardware')
  })

  it.each([
    ['clusters', ['clusters_tab'], 'related_clusters', 'related_entities'],
    ['host', ['host_tab'], 'related_entities', 'related_clusters'],
    ['storage pool', ['storage_pool'], 'related_entities', 'related_clusters'],
    ['virtual machine', ['virtual_machine'], 'related_entities', 'related_clusters'],
    ['storage container', ['storage_container'], 'related_entities', 'related_clusters'],
  ])('related entities %s', async (_n, list, shown, hidden) => {
    h.configInfo = { listOfRelatedEntities: list }
    const ids = tabIds(await mountDetail())
    expect(ids).toContain(shown)
    expect(ids).not.toContain(hidden)
  })

  it('shows the VM tabs only for the matching hypervisor', async () => {
    h.configInfo = { vmwareServer: true }
    const a = tabIds(await mountDetail())
    expect(a).toContain('virtual_machine')
    expect(a).not.toContain('hyper_v_server')
    h.configInfo = { hyperVServer: true }
    const b = tabIds(await mountDetail())
    expect(b).toContain('hyper_v_server')
    expect(b).not.toContain('virtual_machine')
  })

  it.each([
    ['approval status pending', { approvalStatus: 'pending' }, true],
    ['approval pre_approved', { approvalStatus: 'pre_approved' }, false],
    ['checker approval rejected', { checkerApprovalStatus: 'rejected' }, true],
    ['checker pre_approved', { checkerApprovalStatus: 'pre_approved' }, false],
    ['no approval info', {}, false],
  ])('approval tab for an asset with %s', async (_n, extra, shown) => {
    h.asset = { id: 1, assetTypeId: 1, ...extra }
    expect(tabIds(await mountDetail()).includes('approval')).toBe(shown)
  })

  it.each([
    ['pending', 'pending', true],
    ['pre_approved', 'pre_approved', false],
    ['none', undefined, false],
  ])('CI approval tab with ciApprovalStatus %s', async (_n, status, shown) => {
    h.asset = { id: 1, ciTypeId: 50, ciApprovalStatus: status }
    const w = await mountDetail({ moduleName: 'cmdb' })
    expect(tabIds(w).includes('approval')).toBe(shown)
  })

  it.each([
    [
      'asset_hardware',
      { ok: ['baseline'], no: ['consolidate_software', 'installation'] },
      { isComputerAssetType: true },
    ],
    [
      'asset_software',
      {
        ok: ['consolidate_software', 'installation', 'software_meter'],
        no: ['baseline', 'relationship_x'],
      },
      {},
    ],
    [
      'asset_non_it',
      {
        ok: ['financial', 'relationship'],
        no: ['baseline', 'consolidate_software', 'installation', 'software_meter'],
      },
      {},
    ],
    [
      'asset_consumable',
      {
        ok: ['consumable_property', 'financial'],
        no: ['relationship', 'baseline', 'consolidate_software', 'installation'],
      },
      {},
    ],
  ])('module %s tab set', async (moduleName, { ok, no }) => {
    h.asset = { id: 1, assetTypeId: 1 }
    h.configInfo = {}
    const w = await mountDetail({ moduleName })
    const ids = tabIds(w)
    ok.forEach((id) => expect(ids).toContain(id))
    no.forEach((id) => expect(ids).not.toContain(id))
  })

  it('baseline needs a computer asset type', async () => {
    const printer = await mountDetail()
    expect(tabIds(printer)).not.toContain('baseline')
    expect(tabById(printer, 'history').componentProps.showBaselineHistory).toBe(false)
    h.asset = { id: 1, assetTypeId: 1 }
    const computer = await mountDetail()
    expect(tabIds(computer)).toContain('baseline')
    expect(tabById(computer, 'history').componentProps.showBaselineHistory).toBe(true)
  })

  it('CMDB drops asset-only tabs and keeps consolidated/financial hidden', async () => {
    h.asset = { id: 1, ciTypeId: 51 }
    const w = await mountDetail({ moduleName: 'cmdb' })
    const ids = tabIds(w)
    ;[
      'consolidate_software',
      'installation',
      'uninstallation',
      'financial',
      'baseline',
      'geolocation',
    ].forEach((id) => expect(ids).not.toContain(id))
    expect(api.getConfig).toHaveBeenCalledWith('cmdb', 'citype', 51)
  })

  it.each([
    ['server CI with coverage', 50, true, true],
    ['server CI without coverage', 50, false, false],
    ['router CI with coverage', 51, true, false],
  ])('vulnerability tab for %s', async (_n, ciTypeId, cov, shown) => {
    h.asset = { id: 1, ciTypeId, vulnCoverageEnabled: cov }
    const w = await mountDetail({ moduleName: 'cmdb' })
    expect(tabIds(w).includes('vulnerability')).toBe(shown)
  })

  it.each([
    ['computer hardware with coverage', 'asset_hardware', 1, true, ['vulnerability'], true],
    ['non-computer hardware', 'asset_hardware', 2, true, ['vulnerability'], false],
    ['hardware without coverage', 'asset_hardware', 1, false, ['vulnerability'], false],
    ['hardware without the module licence', 'asset_hardware', 1, true, ['asset'], false],
    [
      'software regardless of coverage',
      'asset_software',
      1,
      false,
      ['asset', 'vulnerability'],
      true,
    ],
    ['software without the module licence', 'asset_software', 1, false, ['asset'], false],
  ])('vulnerability tab: %s', async (_n, moduleName, assetTypeId, cov, modules, shown) => {
    h.modules = modules
    h.asset = { id: 1, assetTypeId, vulnCoverageEnabled: cov }
    const w = await mountDetail({ moduleName })
    expect(tabIds(w).includes('vulnerability')).toBe(shown)
  })

  it.each([
    ['prohibited + auto-uninstall on', true, true, true],
    ['prohibited, auto-uninstall off', true, false, false],
    ['not prohibited', false, true, false],
  ])('uninstallation tab: %s', async (_n, prohibited, pref, shown) => {
    h.tenantPrefs = { enableAutoUnistalltionSoftware: pref }
    h.softwareTypes = [{ id: 3, systemName: prohibited ? 'Prohibited' : 'Allowed' }]
    h.asset = { id: 1, assetTypeId: 1, swTypeId: 3 }
    const w = await mountDetail({ moduleName: 'asset_software' })
    expect(tabIds(w).includes('uninstallation')).toBe(shown)
  })

  it.each([
    ['supported and permitted', true, ['asset.can_view_geo_location'], 'asset_hardware', true],
    ['supported, not permitted', true, [], 'asset_hardware', false],
    ['permitted, not supported', false, ['asset.can_view_geo_location'], 'asset_hardware', false],
  ])('geolocation tab: %s', async (_n, supported, allowed, moduleName, shown) => {
    h.configInfo = { geoLocationSupported: supported }
    h.allowed = allowed
    const w = await mountDetail({ moduleName })
    expect(tabIds(w).includes('geolocation')).toBe(shown)
  })

  it.each([
    ['hardware', 'asset_hardware', true, true],
    ['software (out of scope)', 'asset_software', true, false],
    ['hardware without task permission', 'asset_hardware', false, false],
  ])('task tab for %s', async (_n, moduleName, can, shown) => {
    h.canViewTask = can
    const w = await mountDetail({ moduleName })
    expect(tabIds(w).includes('task')).toBe(shown)
  })

  it.each([
    ['archived asset', { id: 1, archived: true, inReview: false }, {}, true, false],
    ['disabled page', { id: 1 }, { disabled: true }, true, false],
    ['record in review', { id: 1, inReview: true }, {}, false, true],
    ['CI in review', { id: 1, ciInReview: true }, {}, false, true],
  ])('task tab view-only state for %s', async (_n, asset, props, disabled, inStage) => {
    h.asset = asset
    const w = await mountDetail(props)
    const p = tabById(w, 'task').componentProps
    expect(p.disabled).toBe(disabled)
    expect(p.parentInStage).toBe(inStage)
  })

  it('shows Relations once the asset has relations, and never the Notes tab', async () => {
    const without = tabIds(await mountDetail())
    expect(without).not.toContain('linked_events')
    h.relationCount = { request: 2, change: '1', junk: 'x' }
    const w = await mountDetail()
    expect(tabIds(w)).toContain('linked_events')
    expect(tabIds(w)).not.toContain('note')
    expect(tabById(w, 'linked_events').componentProps.relationCountByModule).toEqual(
      h.relationCount
    )
    expect(st(w).relationCount).toBe(3)
  })

  it('keeps asset-only software meter/EOSL out of non-software modules', async () => {
    const ids = tabIds(await mountDetail())
    expect(ids).not.toContain('software_meter')
    expect(ids).not.toContain('eosl_insight')
  })

  it.each([
    ['numeric non-zero release', { releaseId: 5 }, true],
    ['zero release', { releaseId: 0 }, false],
    ['string non-numeric release', { releaseId: 'abc' }, true],
    ['empty string release', { releaseId: '' }, false],
    ['no release', { releaseId: null }, false],
  ])('EOSL tab for software with %s', async (_n, group, shown) => {
    api.getPropertyGroupApi.mockResolvedValue({ assetPropertyGroupList: [] })
    const w = await mountDetail({ moduleName: 'asset_software' })
    st(w).handlePropertyGroupLoaded([{ type: 'EoslPropertyGroupRest', ...group }])
    await nextTick()
    expect(tabIds(w).includes('eosl_insight')).toBe(shown)
  })

  it('computer property group support follows the type config', async () => {
    h.configInfo = { property: ['computer_property_group'] }
    const w = await mountDetail()
    expect(tabById(w, 'overview').componentProps.computerPropertiesSupported).toBe(true)
    h.configInfo = { property: [] }
    const w2 = await mountDetail()
    expect(tabById(w2, 'overview').componentProps.computerPropertiesSupported).toBe(false)
  })

  it('tells the Overview which tabs the user can reach', async () => {
    const w = await mountDetail()
    expect(tabById(w, 'overview').componentProps.visibleTabIds).toEqual([
      'overview',
      'relationship',
      'financial',
      'history',
      'note',
      'task',
    ])
  })

  it('creation of components is gated on the Asset licence', async () => {
    h.configInfo = { component: ['software_component'] }
    expect(tabById(await mountDetail(), 'software').componentProps.isCreateDisabled).toBe(false)
    h.modules = ['cmdb']
    expect(tabById(await mountDetail(), 'software').componentProps.isCreateDisabled).toBe(true)
  })
})

describe('AssetDetailView — loading, errors and approval mode', () => {
  it('renders the shell with the loaded asset and announces it', async () => {
    const w = await mountDetail()
    expect(shell(w).props('resource').id).toBe(1)
    expect(w.emitted('resource')[0][0].id).toBe(1)
    expect(api.getApi).toHaveBeenCalledWith('asset_hardware', 1, { archived: true })
    expect(w.findComponent({ name: 'FlotoLoadError' }).exists()).toBe(false)
  })

  it('redirects to the asset list and shows a load error when fetching fails', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    api.getApi.mockRejectedValue({ response: { status: 500 } })
    const w = await mountDetail()
    expect(shell(w).exists()).toBe(false)
    expect(w.findComponent({ name: 'FlotoLoadError' }).attributes('authorization-error')).toBe(
      'false'
    )
    expect(h.replace).toHaveBeenCalledWith({
      name: 'asset-list',
      params: { assetType: 'asset_hardware' },
    })
    spy.mockRestore()
  })

  it('flags authorization errors and redirects CMDB to its CI type list', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    api.getApi.mockRejectedValue({ response: { status: 403 } })
    const w = await mountDetail({ moduleName: 'cmdb' })
    expect(w.findComponent({ name: 'FlotoLoadError' }).attributes('authorization-error')).toBe(
      'true'
    )
    expect(h.replace.mock.calls[0][0].params).toEqual({ ciType: 'base_ci' })
    spy.mockRestore()
  })

  it('treats an error without a response as non-authorization', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    api.getApi.mockRejectedValue(new Error('network'))
    const w = await mountDetail()
    expect(w.findComponent({ name: 'FlotoLoadError' }).attributes('authorization-error')).not.toBe(
      'true'
    )
    spy.mockRestore()
  })

  it.each([
    ['technician', false],
    ['portal user', true],
  ])('approval mode loads through the approval API for a %s', async (_n, portal) => {
    h.portal = portal
    await mountDetail({ isApproval: true, approval: { parentResource: 'x' } })
    expect(api.getApproval).toHaveBeenCalledWith('asset_hardware', 1, portal)
    expect(api.getApi).not.toHaveBeenCalled()
  })

  it('approval mode loads a CI through its parent resource', async () => {
    h.asset = { id: 1, ciTypeId: 50 }
    await mountDetail({
      moduleName: 'cmdb',
      isApproval: true,
      approval: { parentResource: 'asset_hardware' },
    })
    expect(api.getApproval).toHaveBeenCalledWith('asset_hardware', 1, false)
  })

  it('does not blank the page behind the loader while an approval record loads', async () => {
    const w = shallowMount(Detail, {
      props: { moduleName: 'asset_hardware', resourceId: 1, isApproval: true, approval: {} },
      global: { stubs: { DetailV2: ShellStub } },
    })
    expect(w.findComponent({ name: 'FlotoContentLoader' }).attributes('loading')).toBe('false')
    await flushPromises()
  })

  it('reloads the record when the resource id changes', async () => {
    const w = await mountDetail()
    await w.setProps({ resourceId: 2 })
    await flushPromises()
    expect(api.getApi).toHaveBeenLastCalledWith('asset_hardware', 2, { archived: true })
  })

  it('passes pending approvals to the shell and its count', async () => {
    h.usedBy = { items: [{ value: { id: 1 } }, { value: { id: 2 } }] }
    const w = await mountDetail()
    expect(shell(w).props('pendingApprovalCount')).toBe(2)
    expect(w.findComponent({ name: 'PendingApprovalAlert' }).exists()).toBe(true)
  })

  it('shows no approval alert when nothing is waiting', async () => {
    const w = await mountDetail()
    expect(w.findComponent({ name: 'PendingApprovalAlert' }).exists()).toBe(false)
  })

  it('recovers from a failing used-by request with no alerts', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    api.getUsedByOrLocationApi.mockRejectedValue(new Error('x'))
    const w = await mountDetail()
    expect(w.findComponent({ name: 'PendingApprovalAlert' }).exists()).toBe(false)
    spy.mockRestore()
  })

  it.each([
    ['asset_hardware', ['asset', 'cmdb'], { moduleNames: ['cmdb', 'asset_hardware'] }],
    ['asset_hardware', ['asset'], { moduleNames: ['asset_hardware'] }],
    ['asset_hardware', ['cmdb'], { moduleNames: ['cmdb'] }],
    ['asset_software', ['asset'], { moduleName: 'asset_software' }],
  ])('used-by filter for %s with licences %j', async (moduleName, modules, expected) => {
    h.modules = modules
    await mountDetail({ moduleName })
    expect(api.getUsedByOrLocationApi.mock.calls[0][0]).toMatchObject({
      type: 'used_by',
      ids: 1,
      approvalStatus: 'pending',
      ...expected,
    })
  })

  it('counts only pending approvals into the Overview badge and survives a failure', async () => {
    h.approvals = { items: [{ status: 'pending' }, { status: 'approved' }, { status: 'pending' }] }
    const w = await mountDetail()
    expect(tabById(w, 'overview').componentProps.pendingApprovalCount).toBe(2)
    api.getResourceApprovals.mockRejectedValue(new Error('x'))
    await st(w).getPendingApprovalCount()
    expect(tabById(w, 'overview').componentProps.pendingApprovalCount).toBe(0)
  })
})

describe('AssetDetailView — header', () => {
  it('shows barcode and QR for assets, neither barcode nor QR for CIs', async () => {
    h.asset = { id: 1, assetTypeId: 1, barCode: 'B-1' }
    const w = await mountDetail()
    expect(w.findComponent({ name: 'BarcodeRenderer' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'QrCodeRenderer' }).exists()).toBe(true)
    h.asset = { id: 1, ciTypeId: 50, barCode: 'B-1' }
    const ci = await mountDetail({ moduleName: 'cmdb' })
    expect(ci.findComponent({ name: 'BarcodeRenderer' }).exists()).toBe(false)
    expect(ci.findComponent({ name: 'QrCodeRenderer' }).exists()).toBe(false)
  })

  it('omits the barcode when the asset has none', async () => {
    const w = await mountDetail()
    expect(w.findComponent({ name: 'BarcodeRenderer' }).exists()).toBe(false)
  })

  it.each([
    ['software, editable', 'asset_software', {}, 'ComplinceNotificationBtn', true],
    ['software, disabled', 'asset_software', { disabled: true }, 'ComplinceNotificationBtn', false],
    ['hardware', 'asset_hardware', {}, 'ComplinceNotificationBtn', false],
    ['consumable, editable', 'asset_consumable', {}, 'QuantityNotificationBtn', true],
    [
      'consumable, disabled',
      'asset_consumable',
      { disabled: true },
      'QuantityNotificationBtn',
      false,
    ],
    ['hardware', 'asset_hardware', {}, 'QuantityNotificationBtn', false],
  ])('%s -> %s shown=%s', async (_n, moduleName, props, name, shown) => {
    const w = await mountDetail({ moduleName, ...props })
    expect(w.findComponent({ name }).exists()).toBe(shown)
  })

  it('treats an archived asset as read-only', async () => {
    h.asset = { id: 1, assetTypeId: 1, archived: true }
    const w = await mountDetail({ moduleName: 'asset_software' })
    expect(shell(w).props('disabled')).toBeTruthy()
    expect(w.findComponent({ name: 'ComplinceNotificationBtn' }).exists()).toBe(false)
  })

  it('the host can replace the whole action area', async () => {
    const w = await mountDetail(
      {},
      { slots: { actions: () => vh('i', { class: 'custom-actions' }) } }
    )
    expect(w.find('.custom-actions').exists()).toBe(true)
    expect(w.findComponent({ name: 'ActionMenu' }).exists()).toBe(false)
  })

  it('refresh button reloads the record behind the loader', async () => {
    const w = await mountDetail()
    api.getApi.mockClear()
    await w.find('.actions button').trigger('click')
    await flushPromises()
    expect(api.getApi).toHaveBeenCalledTimes(1)
    expect(st(w).loading).toBe(false)
  })
})

describe('AssetDetailView — action menu', () => {
  const menu = (w) => w.findComponent({ name: 'ActionMenu' })

  it('archives, then tells the host the asset is gone', async () => {
    const w = await mountDetail()
    menu(w).vm.$emit('archive', true)
    await flushPromises()
    expect(api.deleteAssetApi).toHaveBeenCalledWith('asset_hardware', 1, { archiveAgent: true })
    expect(w.emitted('delete')).toHaveLength(1)
  })

  it('runs variance detection and re-renders the baseline tab', async () => {
    h.configInfo = {}
    const w = await mountDetail({}, {})
    st(w).activeTabKey = 'baseline'
    const before = st(w).tabsRerenderCount
    menu(w).vm.$emit('variance-detection')
    await flushPromises()
    expect(api.varianceDetectionManuallyApi).toHaveBeenCalledWith(1)
    expect(st(w).tabsRerenderCount).toBe(before + 1)
  })

  it('refresh from the menu returns to Overview and rebuilds the tabs', async () => {
    const w = await mountDetail()
    st(w).activeTabKey = 'history'
    api.getApi.mockClear()
    menu(w).vm.$emit('refresh')
    await flushPromises()
    expect(st(w).activeTabKey).toBe('overview')
    expect(api.getApi).toHaveBeenCalled()
  })

  it('an approval change re-reads the record', async () => {
    const w = await mountDetail()
    api.getApi.mockClear()
    menu(w).vm.$emit('approval-changed')
    await flushPromises()
    expect(api.getApi).toHaveBeenCalledTimes(1)
  })

  it('menu update events go through the detail update path', async () => {
    const w = await mountDetail()
    menu(w).vm.$emit('update', { name: 'N' })
    await flushPromises()
    expect(api.updateApi).toHaveBeenCalled()
  })
})

describe('AssetDetailView — update()', () => {
  const lastPayload = () => api.updateApi.mock.calls.at(-1)

  it('sends the change with the asset identity and no approval message by default', async () => {
    h.asset = { id: 1, assetTypeId: 1, type: 'HardwareAssetRest' }
    const w = await mountDetail()
    await st(w).update({ name: 'N' })
    expect(lastPayload()).toEqual([
      'asset_hardware',
      { id: 1, type: 'HardwareAssetRest', name: 'N' },
      undefined,
      undefined,
      undefined,
    ])
  })

  it('merges the response and the edit into the displayed asset, and notifies the host', async () => {
    const onChange = vi.fn()
    api.updateApi.mockResolvedValue({ id: 1, name: 'server-name' })
    const w = await mountDetail({ onChange })
    await st(w).update({ name: 'edited', managedById: 3 })
    expect(shell(w).props('resource')).toMatchObject({ name: 'edited', managedById: 3 })
    expect(onChange).toHaveBeenCalledWith({ id: 1, name: 'server-name' })
  })

  it('works without an onChange host', async () => {
    const w = await mountDetail()
    await expect(st(w).update({ name: 'x' })).resolves.toBeDefined()
  })

  it('uses the CI discriminator for CMDB updates', async () => {
    h.asset = { id: 1, ciTypeId: 50 }
    const w = await mountDetail({ moduleName: 'cmdb' })
    await st(w).update({ ciName: 'x' })
    expect(lastPayload()[2]).toBe('ci')
  })

  it('submits a request-for-approval message when the module asks for approval', async () => {
    h.customRules = { asset_hardware: true }
    const w = await mountDetail()
    await st(w).update({ name: 'x' })
    expect(lastPayload()[4]).toBe('your_request_is_submitted_for_approval')
  })

  it('switches to the Approvals tab when an approval-gated change is left pending', async () => {
    h.customRules = { asset_hardware: true }
    h.asset = { id: 1, assetTypeId: 1, approvalStatus: 'pending' }
    api.updateApi.mockResolvedValue({ id: 1, checkerApprovalStatus: 'pending' })
    const w = await mountDetail()
    api.getApi.mockClear()
    await st(w).update({ name: 'x' })
    await flushPromises()
    expect(api.getApi).toHaveBeenCalled()
    expect(st(w).activeTabKey).toBe('approval')
  })

  it('does not chase approval for a pre-approved or approval-less response', async () => {
    h.customRules = { asset_hardware: true }
    api.updateApi.mockResolvedValue({ id: 1, checkerApprovalStatus: 'pre_approved' })
    const w = await mountDetail()
    api.getApi.mockClear()
    const out = await st(w).update({ name: 'x' })
    expect(out.checkerApprovalStatus).toBe('pre_approved')
    expect(api.getApi).not.toHaveBeenCalled()
  })

  it('defers to form rules when an on-change rule qualifies, without saving', async () => {
    const rules = rulesCtx({ isFormRuleQualified: vi.fn(() => true) })
    const w = await mountDetail({}, { rules })
    const out = st(w).update({ name: 'x' })
    expect(out).toBeUndefined()
    expect(api.updateApi).not.toHaveBeenCalled()
    const [data, , opts] = rules.applyFormRules.mock.calls.at(-1)
    expect(data).toMatchObject({ id: 1, name: 'x' })
    expect(opts).toMatchObject({ eventType: 'change', triggerFields: ['name'] })
  })

  it('skips the form rule check when asked (edit modal submit)', async () => {
    const rules = rulesCtx({ isFormRuleQualified: vi.fn(() => true) })
    const w = await mountDetail({}, { rules })
    await st(w).update({ name: 'x' }, false, false)
    expect(api.updateApi).toHaveBeenCalled()
  })

  it.each([
    ['product', { productId: 2 }],
    ['acquisition time', { acquitionTime: 5 }],
    ['serial number', { serialNumber: 'S' }],
    ['CI type', { ciTypeId: 3 }],
    ['asset type', { assetTypeId: 2 }],
  ])('a %s change re-reads the record', async (_n, change) => {
    const w = await mountDetail()
    api.getApi.mockClear()
    await st(w).update(change)
    await flushPromises()
    expect(api.getApi).toHaveBeenCalled()
  })

  it('an asset type change on consumables refreshes the quantity tab, otherwise Overview', async () => {
    h.asset = { id: 1, assetTypeId: 1 }
    const w = await mountDetail({ moduleName: 'asset_consumable' })
    st(w).activeTabKey = 'consumable_property'
    const before = st(w).tabsRerenderCount
    await st(w).update({ assetTypeId: 2 })
    expect(st(w).tabsRerenderCount).toBe(before + 1)
    const hw = await mountDetail()
    const hwBefore = st(hw).tabsRerenderCount
    await st(hw).update({ assetTypeId: 2 })
    expect(st(hw).tabsRerenderCount).toBe(hwBefore + 1)
  })

  it('re-reads used-by when assignees change', async () => {
    const w = await mountDetail()
    api.getUsedByOrLocationApi.mockClear()
    await st(w).update({ assignedUserIds: [1] })
    expect(api.getUsedByOrLocationApi).toHaveBeenCalled()
  })

  it('re-reads after any change when asset form rules apply', async () => {
    const rules = rulesCtx({ hasAssetFormRules: true })
    const w = await mountDetail({}, { rules })
    api.getApi.mockClear()
    await st(w).update({ description: 'd' })
    await flushPromises()
    expect(api.getApi).toHaveBeenCalled()
  })

  it.each([
    ['non-IT assets', 'asset_non_it', false, true],
    ['forced updates', 'asset_hardware', true, true],
    ['ordinary updates', 'asset_hardware', false, false],
  ])('full refresh for %s: %s', async (_n, moduleName, force, refreshed) => {
    const w = await mountDetail({ moduleName })
    api.getApi.mockClear()
    await st(w).update({ description: 'd' }, force)
    await flushPromises()
    expect(api.getApi.mock.calls.length > 0).toBe(refreshed)
  })

  it('an empty change just re-reads (consumables re-render the quantity tab)', async () => {
    const w = await mountDetail({ moduleName: 'asset_consumable' })
    api.getApi.mockClear()
    await st(w).update({})
    expect(api.updateApi).not.toHaveBeenCalled()
    expect(api.getApi).toHaveBeenCalledTimes(1)
    const hw = await mountDetail()
    api.getApi.mockClear()
    await st(hw).update({})
    expect(api.getApi).toHaveBeenCalledTimes(1)
  })
})

describe('AssetDetailView — refreshTicket()', () => {
  it('moves to Approvals when asked and the asset awaits approval', async () => {
    h.asset = { id: 1, assetTypeId: 1, approvalStatus: 'pending' }
    const w = await mountDetail()
    await st(w).refreshTicket(['approval'])
    expect(st(w).activeTabKey).toBe('approval')
  })

  it.each([
    ['already there', 'approval', 'pending'],
    ['pre-approved', 'overview', 'pre_approved'],
  ])('stays put on approval request when %s', async (_n, active, status) => {
    h.asset = { id: 1, assetTypeId: 1, approvalStatus: status, checkerApprovalStatus: 'pending' }
    const w = await mountDetail()
    st(w).activeTabKey = active
    await st(w).refreshTicket(['approval'])
    expect(st(w).activeTabKey).toBe(active)
  })

  it('remounts the active tab only when it is among the requested ones', async () => {
    const w = await mountDetail()
    const n = st(w).tabsRerenderCount
    await st(w).refreshTicket(['history'])
    expect(st(w).tabsRerenderCount).toBe(n)
    await st(w).refreshTicket(['overview'])
    expect(st(w).tabsRerenderCount).toBe(n + 1)
  })

  it('rebuilds the tabs after a geolocation or financial edit', async () => {
    const w = await mountDetail({ moduleName: 'asset_non_it' })
    st(w).activeTabKey = 'financial'
    const before = tabById(w, 'overview')
    await st(w).refreshTicket(['financial', 'geolocation'])
    await flushPromises()
    expect(tabById(w, 'overview')).not.toBe(before)
  })

  it('keeps the page loader off unless asked', async () => {
    const w = await mountDetail()
    const p = st(w).refreshTicket()
    expect(st(w).loading).toBe(false)
    await p
    const p2 = st(w).refreshTicket(undefined, true)
    expect(st(w).loading).toBe(true)
    await p2
    expect(st(w).loading).toBe(false)
  })

  it('drops the loader even if the re-read fails', async () => {
    const w = await mountDetail()
    api.getApi.mockRejectedValueOnce(new Error('x'))
    await expect(st(w).refreshTicket(undefined, true)).rejects.toThrow('x')
    expect(st(w).loading).toBe(false)
  })

  describe('software EOSL data', () => {
    it('fetches the EOSL property group for software and stores it', async () => {
      api.getPropertyGroupApi.mockResolvedValue({
        assetPropertyGroupList: [{ type: 'EoslPropertyGroupRest', releaseId: 9 }],
      })
      const w = await mountDetail({ moduleName: 'asset_software' })
      await st(w).refreshTicket(['eosl_insight'])
      expect(api.getPropertyGroupApi).toHaveBeenCalledWith('asset_software', 1)
      expect(st(w).eoslInsightData.releaseId).toBe(9)
      expect(shell(w).props('eoslData').releaseId).toBe(9)
    })

    it('tolerates a response without a group list', async () => {
      api.getPropertyGroupApi.mockResolvedValue({})
      const w = await mountDetail({ moduleName: 'asset_software' })
      await st(w).refreshTicket()
      expect(st(w).eoslInsightData).toBeNull()
    })

    it('shows the EOSL tab as loading while its own tab is refreshed', async () => {
      const w = await mountDetail({ moduleName: 'asset_software' })
      st(w).activeTabKey = 'eosl_insight'
      await flushPromises()
      let resolve
      api.getPropertyGroupApi.mockReturnValueOnce(new Promise((r) => (resolve = r)))
      const p = st(w).refreshTicket(['eosl_insight'])
      await flushPromises()
      expect(st(w).eoslLoading).toBe(true)
      resolve({ assetPropertyGroupList: [] })
      await p
      expect(st(w).eoslLoading).toBe(false)
    })

    it('clears EOSL data for non-software modules', async () => {
      const w = await mountDetail()
      st(w).eoslInsightData = { releaseId: 1 }
      await st(w).refreshTicket()
      expect(st(w).eoslInsightData).toBeNull()
      expect(api.getPropertyGroupApi).not.toHaveBeenCalled()
    })

    it('opening the EOSL tab loads its data once and survives failure', async () => {
      const w = await mountDetail({ moduleName: 'asset_software' })
      api.getPropertyGroupApi.mockClear()
      st(w).activeTabKey = 'eosl_insight'
      await flushPromises()
      expect(api.getPropertyGroupApi).toHaveBeenCalledTimes(1)
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      api.getPropertyGroupApi.mockRejectedValueOnce(new Error('x'))
      st(w).activeTabKey = 'history'
      await nextTick()
      st(w).activeTabKey = 'eosl_insight'
      await flushPromises()
      expect(spy).toHaveBeenCalled()
      expect(st(w).eoslLoading).toBe(false)
      spy.mockRestore()
    })

    it('does not fetch EOSL data when another module opens a tab of that name', async () => {
      const w = await mountDetail()
      api.getPropertyGroupApi.mockClear()
      st(w).activeTabKey = 'eosl_insight'
      await flushPromises()
      expect(api.getPropertyGroupApi).not.toHaveBeenCalled()
    })

    it('a version bump on the EOSL tab re-reads, elsewhere it does not', async () => {
      h.asset = { id: 1, assetTypeId: 1, version: 1 }
      const w = await mountDetail({ moduleName: 'asset_software' })
      st(w).activeTabKey = 'history'
      await flushPromises()
      api.getApi.mockClear()
      st(w).asset = { ...st(w).asset, version: 2 }
      await flushPromises()
      expect(api.getApi).not.toHaveBeenCalled()
      st(w).activeTabKey = 'eosl_insight'
      await flushPromises()
      api.getApi.mockClear()
      st(w).asset = { ...st(w).asset, version: 3 }
      await flushPromises()
      expect(api.getApi).toHaveBeenCalled()
    })
  })
})

describe('AssetDetailView — tab navigation', () => {
  it('initial tab comes from the URL, then pending split-panel state', async () => {
    h.query = { activeTab: 'history' }
    expect(st(await mountDetail()).activeTabKey).toBe('history')
    h.query = {}
    h.pendingPanelTab = 'task'
    expect(st(await mountDetail()).activeTabKey).toBe('task')
  })

  it('resets the shell scroll when the tab changes', async () => {
    const w = await mountDetail()
    st(w).activeTabKey = 'history'
    await flushPromises()
    expect(shellRef.reset).toHaveBeenCalled()
  })

  it('navigates only to tabs the user can see, carrying the history type', async () => {
    const w = await mountDetail()
    st(w).handleNavigateTab('history', { historyType: 'baseline' })
    expect(st(w).activeTabKey).toBe('history')
    expect(st(w).requestedHistoryType).toBe('baseline')
    st(w).handleNavigateTab('task')
    expect(st(w).requestedHistoryType).toBeNull()
    st(w).handleNavigateTab('nope')
    expect(st(w).activeTabKey).toBe('task')
    st(w).handleNavigateTab('history', undefined)
    expect(st(w).activeTabKey).toBe('history')
  })

  it('the shell mirrors the selected tab key both ways', async () => {
    const w = await mountDetail()
    shell(w).vm.$emit('update:activeTabKey', 'task')
    await nextTick()
    expect(st(w).activeTabKey).toBe('task')
    expect(shell(w).props('activeTabKey')).toBe('task')
  })

  it('hides the added-relations tab and lands on a tab when relations vanish', async () => {
    h.relationCount = { request: 1 }
    const w = await mountDetail()
    st(w).activeTabKey = 'linked_events'
    h.relationCount = {}
    await st(w).getRelationModuleCount()
    expect(st(w).activeTabKey).toBe('overview')
  })

  it('adding a relation from the header jumps to Relations and remounts the body', async () => {
    const w = await mountDetail()
    h.relationCount = { request: 1 }
    const n = st(w).tabsRerenderCount
    shell(w).vm.$emit('relation-added')
    await flushPromises()
    expect(st(w).activeTabKey).toBe('linked_events')
    expect(st(w).tabsRerenderCount).toBe(n + 1)
  })

  it('does not jump when the added relation still leaves the tab hidden', async () => {
    const w = await mountDetail()
    shell(w).vm.$emit('relation-added')
    await flushPromises()
    expect(st(w).activeTabKey).toBe('overview')
  })

  it('consumables fall back to Overview, or the quantity tab, when the chosen tab is unavailable', async () => {
    h.query = { activeTab: 'hardware' }
    const w = await mountDetail({ moduleName: 'asset_consumable' })
    expect(st(w).activeTabKey).toBe('overview')
    expect(
      shell(w)
        .props('tabs')
        .map((t) => t.id)
    ).toContain('consumable_property')
  })

  it('consumables keep a valid choice', async () => {
    h.query = { activeTab: 'consumable_property' }
    const w = await mountDetail({ moduleName: 'asset_consumable' })
    expect(st(w).activeTabKey).toBe('consumable_property')
  })

  it('consumables do not leave Relations once it is chosen', async () => {
    h.relationCount = { request: 1 }
    h.query = { activeTab: 'linked_events' }
    const w = await mountDetail({ moduleName: 'asset_consumable' })
    expect(st(w).activeTabKey).toBe('linked_events')
  })

  it('a software-type change rebuilds the tabs', async () => {
    const w = await mountDetail({ moduleName: 'asset_software' })
    const before = st(w).allowedTabs
    st(w).asset = { ...st(w).asset, swTypeId: 9 }
    await flushPromises()
    expect(st(w).allowedTabs).not.toBe(before)
  })

  it('applies a pending panel tab when the panel is reactivated', async () => {
    const w = await mountDetail()
    h.pendingPanelTab = 'task'
    w.vm.$.a?.forEach((fn) => fn())
    await nextTick()
    expect(st(w).activeTabKey).toBe('task')
  })
})

describe('AssetDetailView — tab body', () => {
  it('renders the active tab with the update hook and resource context', async () => {
    h.query = { activeTab: 'task' }
    const w = await mountDetail()
    const body = w.findComponent({ name: 'TaskContainer' })
    expect(body.props()).toMatchObject({
      resourceId: 1,
      moduleName: 'asset_hardware',
      disabled: false,
    })
  })

  it('makes tabs view-only on a disabled page', async () => {
    h.query = { activeTab: 'task' }
    const w = await mountDetail({ disabled: true })
    expect(w.findComponent({ name: 'TaskContainer' }).props('disabled')).toBe(true)
  })

  it('notes follow the page disabled state', async () => {
    h.query = { activeTab: 'note' }
    const editable = await mountDetail()
    await flushPromises()
    expect(editable.find('note-container-stub').attributes('disabled')).toBe('false')
    const readOnly = await mountDetail({ disabled: true })
    await flushPromises()
    expect(readOnly.find('note-container-stub').attributes('disabled')).toBe('true')
  })

  it('relation events from the body refetch the counts', async () => {
    h.relationCount = { request: 1 }
    h.query = { activeTab: 'linked_events' }
    const w = await mountDetail()
    const rel = w.findComponent({ name: 'RelationContainer' })
    api.getRelationCount.mockClear()
    rel.vm.$emit('relation-added')
    rel.vm.$emit('relation-removed')
    expect(api.getRelationCount).toHaveBeenCalledTimes(2)
    expect(rel.props('subModuleName')).toBe('asset_hardware')
  })

  it('body refresh and navigation events act on the detail', async () => {
    h.relationCount = { request: 1 }
    h.query = { activeTab: 'linked_events' }
    const w = await mountDetail()
    const rel = w.findComponent({ name: 'RelationContainer' })
    api.getApi.mockClear()
    rel.vm.$emit('refresh', ['linked_events'])
    await flushPromises()
    expect(api.getApi).toHaveBeenCalled()
    const fresh = w.findComponent({ name: 'RelationContainer' })
    fresh.vm.$emit('navigate-tab', 'history', {})
    expect(st(w).activeTabKey).toBe('history')
    fresh.vm.$emit('refresh-page')
    expect(st(w).activeTabKey).toBe('overview')
  })

  it('CMDB relations use the CMDB module name', async () => {
    h.asset = { id: 1, ciTypeId: 50 }
    h.relationCount = { request: 1 }
    h.query = { activeTab: 'linked_events' }
    const w = await mountDetail({ moduleName: 'cmdb' })
    expect(w.findComponent({ name: 'RelationContainer' }).props('moduleName')).toBe('cmdb')
  })

  it('renders the host default slot instead of the tab body while the info panel is expanded', async () => {
    const w = await mountDetail({}, { slots: { default: () => vh('i', { class: 'host-body' }) } })
    expect(w.find('.host-body').exists()).toBe(true)
    st(w).handleExpansionChange(true)
    await nextTick()
    expect(w.find('.host-body').exists()).toBe(false)
  })

  it('exposes the tab icon lookup to the shell', async () => {
    const w = await mountDetail()
    expect(shell(w).props('getTabIcon')('history')).toBe('icon-history')
  })

  it('merges rule state per field and falls back to an empty state', async () => {
    const rules = rulesCtx({ fieldRulesState: { productId: { hide: true } } })
    const w = await mountDetail({}, { rules })
    expect(shell(w).props('singleFieldRulesStateFn')('productId')).toEqual({ hide: true })
    expect(shell(w).props('singleFieldRulesStateFn')('other')).toEqual({})
  })
})

describe('AssetDetailView — form rules and edit modal', () => {
  it('applies on-load rules in view-only mode when they qualify', async () => {
    const rules = rulesCtx({ isFormRuleQualified: vi.fn(() => true) })
    await mountDetail({}, { rules })
    const [data, mode, opts] = rules.applyFormRules.mock.calls[0]
    expect(data).toMatchObject({ id: 1 })
    expect(mode).toEqual({ viewOnlyMode: true })
    expect(opts).toMatchObject({ eventType: 'load', userTypes: 'all_users' })
  })

  it('does not run on-load rules when none qualify', async () => {
    const rules = rulesCtx()
    await mountDetail({}, { rules })
    expect(rules.applyFormRules).not.toHaveBeenCalled()
  })

  it('opens the edit modal for the current asset when a tab asks to edit properties', async () => {
    const rules = rulesCtx()
    const w = await mountDetail({}, { rules })
    shell(w).vm.$emit('edit-property-tab')
    expect(rules.handleShowEditFormModal).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
  })

  it('shows the edit modal with rule-updated values overlaid on the asset', async () => {
    const rules = rulesCtx({ showEditFormModal: true, updatedResource: { name: 'rule-name' } })
    h.configInfo = {}
    const w = await mountDetail({}, { rules })
    const modal = w.findComponent({ name: 'AssetFormEditModal' })
    expect(modal.exists()).toBe(true)
    expect(modal.attributes('module-name') ?? modal.props?.('moduleName')).toBeDefined()
    expect(st(w).formRulesContext.updatedResource.name).toBe('rule-name')
  })

  it('hides the edit modal by default', async () => {
    const w = await mountDetail({}, { rules: rulesCtx() })
    expect(w.findComponent({ name: 'AssetFormEditModal' }).exists()).toBe(false)
  })

  it('saving from the modal updates without re-evaluating change rules, then closes it', async () => {
    const rules = rulesCtx({ showEditFormModal: true, isFormRuleQualified: vi.fn(() => true) })
    const w = await mountDetail({}, { rules })
    rules.applyFormRules.mockClear()
    const out = await st(w).handleSubmitEditFormFn({ name: 'saved' })
    expect(api.updateApi).toHaveBeenCalled()
    expect(rules.handleHideEditFormModal).toHaveBeenCalled()
    expect(rules.setInitState).toHaveBeenCalled()
    expect(rules.applyFormRules).toHaveBeenCalledTimes(1)
    expect(out.name).toBe('saved')
  })

  it('cancelling the modal closes it and restores rule state', async () => {
    const rules = rulesCtx({ showEditFormModal: true })
    const w = await mountDetail({}, { rules })
    w.findComponent({ name: 'AssetFormEditModal' }).vm.$emit('cancel')
    expect(rules.handleHideEditFormModal).toHaveBeenCalled()
    expect(rules.setInitState).toHaveBeenCalled()
  })

  it.each([
    ['configured', true, true],
    ['not configured', false, false],
  ])('asset form rules are %s', async (_n, has, expected) => {
    const w = await mountDetail({}, { rules: rulesCtx({ hasAssetFormRules: has }) })
    expect(st(w).isFormRulesAvailable).toBe(expected)
  })
})

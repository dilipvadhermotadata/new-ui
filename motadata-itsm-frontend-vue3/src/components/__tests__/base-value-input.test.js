import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'

// Mock composables and data
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: vi.fn((k) => k), tc: vi.fn((k) => k) }),
}))

vi.mock('@data/operator', () => ({
  currentDateSupportedOperators: ['between', 'not_between'],
}))

vi.mock('@constants', () => ({
  default: {
    TASK: 'task',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    ASSET: 'asset',
    CHANGE: 'change',
    PROJECT: 'project',
    RELEASE: 'release',
    REQUEST: 'request',
    PROBLEM: 'problem',
    APPROVER: 'approver',
    CMDB: 'cmdb',
  },
}))

// Mock all locally imported picker components
vi.mock('@components/data-picker/asset-movement-type-picker.vue', () => ({
  default: { name: 'AssetMovementTypePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/asset-condition-picker.vue', () => ({
  default: { name: 'AssetConditionPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/asset-movement-status-picker.vue', () => ({
  default: { name: 'AssetMovementStatusPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/product-picker.vue', () => ({
  default: { name: 'ProductPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/vendor-picker.vue', () => ({
  default: { name: 'VendorPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/origin-picker.vue', () => ({
  default: { name: 'OriginPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/asset-group-picker.vue', () => ({
  default: { name: 'AssetGroupPicker', template: '<div />', props: ['modelValue', 'moduleName'] },
}))
vi.mock('@components/data-picker/software-type-picker.vue', () => ({
  default: { name: 'SoftwareTypePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/manufacturer-picker.vue', () => ({
  default: { name: 'ManufacturerPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/software-license-type-picker.vue', () => ({
  default: { name: 'SoftwareLicenseTypePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/bytes-picker.vue', () => ({
  default: { name: 'BytesPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/hertz-picker.vue', () => ({
  default: { name: 'HertzPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/asset-picker-drawer.vue', () => ({
  default: { name: 'AssetPickerDrawer', template: '<div />', props: ['modelValue', 'moduleName'] },
}))
vi.mock('@components/data-picker/contract-status-picker.vue', () => ({
  default: { name: 'ContractStatusPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/contract-picker.vue', () => ({
  default: { name: 'ContractPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/contract-type-picker.vue', () => ({
  default: { name: 'ContractTypePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/incomming-email-config-picker.vue', () => ({
  default: { name: 'IncommingEmailConfigPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/release-risk-type-picker.vue', () => ({
  default: { name: 'ReleaseRiskTypePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/release-type-picker.vue', () => ({
  default: { name: 'ReleaseTypePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/release-reason-type-picker.vue', () => ({
  default: { name: 'ReleaseReasonTypePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/technician-from-picker.vue', () => ({
  default: { name: 'TechnicianFromPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/gl-code-picker.vue', () => ({
  default: { name: 'GlCodePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/cost-center-picker.vue', () => ({
  default: { name: 'CostCenterPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/tree-picker/_base-tree-picker.vue', () => ({
  default: { name: 'TreePicker', template: '<div />', props: ['modelValue', 'options'] },
}))
vi.mock('@components/data-picker/project-risk-type-picker.vue', () => ({
  default: { name: 'ProjectRiskTypePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/project-status-picker.vue', () => ({
  default: { name: 'ProjectStatusPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/feedback-picker.vue', () => ({
  default: { name: 'FeedbackPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/remote-office-picker.vue', () => ({
  default: { name: 'RemoteOfficePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/computer-group-picker.vue', () => ({
  default: { name: 'ComputerGroupPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/deployment-policy-picker.vue', () => ({
  default: { name: 'DeploymentPolicyPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/manage-baseline-picker.vue', () => ({
  default: { name: 'ManageBaselinePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/os-application-picker.vue', () => ({
  default: { name: 'OsApplicationPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@/modules/os-deployment/components/os-image-picker.vue', () => ({
  default: { name: 'OsImagePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/architecture-picker.vue', () => ({
  default: { name: 'ArchitecturePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/registry-template-picker.vue', () => ({
  default: { name: 'RegistryTemplatePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/packages-picker.vue', () => ({
  default: { name: 'PackagesPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/time-picker-calender.vue', () => ({
  default: { name: 'TimePickerCalender', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@/modules/knowledge/components/folder-picker.vue', () => ({
  default: { name: 'FolderPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/datetime-value-input.vue', () => ({
  default: { name: 'DatetimeValueInput', template: '<div />', props: ['modelValue', 'showTime'] },
}))
vi.mock('@components/data-picker/currency-picker.vue', () => ({
  default: { name: 'CurrencyPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/date-variable-picker.vue', () => ({
  default: {
    name: 'DateVariablePicker',
    template: '<div />',
    props: ['modelValue', 'options', 'showTime'],
  },
}))
vi.mock('@components/data-picker/support-portal-picker.vue', () => ({
  default: { name: 'SupportPortalPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/sso-config-picker.vue', () => ({
  default: { name: 'SsoConfigPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/service-catalog-picker.vue', () => ({
  default: { name: 'ServiceCatalogPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/leave-type-picker.vue', () => ({
  default: { name: 'LeaveTypePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/task-dependency-stage-picker.vue', () => ({
  default: { name: 'TaskDependencyStagePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/patch-type-picker.vue', () => ({
  default: { name: 'PatchTypePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/messenger-app-config-picker.vue', () => ({
  default: { name: 'MessengerAppConfigPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/poller-config-picker.vue', () => ({
  default: { name: 'PollerConfigPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/warranty-sync-picker.vue', () => ({
  default: { name: 'WarrantySyncPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@components/data-picker/file-server-picker.vue', () => ({
  default: { name: 'FileServerPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@/editor/rich-editor.vue', () => ({
  default: { name: 'FlotoRichEditor', template: '<div />', props: ['modelValue'] },
}))
vi.mock('./data-picker/credential-profile-picker.vue', () => ({
  default: { name: 'credentialProfilePicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('./data-picker/access-scope-picker.vue', () => ({
  default: { name: 'AccessScopePicker', template: '<div />', props: ['modelValue'] },
}))

// "no global Floto imports" rule targets app code, not specs — this is the component under test.
// nosemgrep: no-import-floto-components
import FlotoValueInput from '../_base-value-input.vue'

// Floto/M pickers NOT in setup.js global stubs — need to register them
const EXTRA_STUBS = [
  'FlotoPriorityPicker',
  'FlotoStatusPicker',
  'FlotoTimeZonePicker',
  'FlotoImpactPicker',
  'FlotoUrgencyPicker',
  'FlotoLocationPicker',
  'FlotoRolePicker',
  'FlotoAssetTypePicker',
  'FlotoCITypePicker',
  'FlotoDepartmentPicker',
  'FlotoSupportLevelPicker',
  'FlotoUCEscalationLevelPicker',
  'FlotoUCResponseEscalationLevelPicker',
  'FlotoSourcePicker',
  'FlotoTechnicianPicker',
  'FlotoBusinessServicePicker',
  'FlotoTaskTypePicker',
  'FlotoTagsPicker',
  'FlotoTagsInput',
  'FlotoTechnicianGroupPicker',
  'FlotoRequesterPicker',
  'FlotoRequesterGroupPicker',
  'FlotoServiceCategoryPicker',
  'FlotoAttachment',
  'FlotoApprovalStatusPicker',
  'FlotoRiskTypePicker',
  'FlotoChangeTypePicker',
  'FlotoProjectTypePicker',
  'FlotoReasonTypePicker',
  'FlotoEstimatedTimePicker',
  'FlotoDaytimePicker',
  'FlotoTargetEnvironmentPicker',
  'FlotoTemplatePicker',
  'FlotoModuleSelector',
  'FlotoUserGroupPicker',
  'FlotoTransitionModelPicker',
  'FlotoRichEditor',
]

const extraStubs = {}
EXTRA_STUBS.forEach((name) => {
  extraStubs[name] = {
    name,
    template: `<div class="stub-${name}"><slot /></div>`,
    props: { modelValue: { default: undefined } },
  }
})

// FlotoModuleSelector needs availableModules declared so the "flotoManagedModels"
// branch can be asserted on the passed module list (not just existence).
extraStubs.FlotoModuleSelector = {
  name: 'FlotoModuleSelector',
  template: '<div class="stub-FlotoModuleSelector"><slot /></div>',
  props: { modelValue: { default: undefined }, availableModules: { default: undefined } },
}

describe('FlotoValueInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const factory = (props = {}, attrs = {}) => {
    return shallowMount(FlotoValueInput, {
      props,
      attrs,
      global: {
        stubs: extraStubs,
      },
    })
  }

  // Helper: find component by stub class
  const findStub = (wrapper, name) => wrapper.find(`.stub-${name}`)

  // ────────────────────────────────────────────────────────────
  // Rendering & Default Behavior
  // ────────────────────────────────────────────────────────────
  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = factory()
      expect(wrapper.exists()).toBe(true)
    })

    it('renders MInput as default fallback when no inputType matches', () => {
      const wrapper = factory()
      expect(findStub(wrapper, 'MInput').exists()).toBe(true)
    })

    it('renders MInput for unknown inputType', () => {
      const wrapper = factory({ inputType: 'unknownType' })
      expect(findStub(wrapper, 'MInput').exists()).toBe(true)
    })
  })

  // ────────────────────────────────────────────────────────────
  // Dropdown Pickers (FlotoDropdownPicker)
  // ────────────────────────────────────────────────────────────
  describe('dropdown inputTypes', () => {
    it('renders FlotoDropdownPicker for inputType "dropdown"', () => {
      const wrapper = factory({ inputType: 'dropdown', options: [{ key: 1, text: 'A' }] })
      expect(findStub(wrapper, 'FlotoDropdownPicker').exists()).toBe(true)
    })

    it('renders FlotoDropdownPicker for inputType "multiSelectDropdown"', () => {
      const wrapper = factory({ inputType: 'multiSelectDropdown', options: [] })
      expect(findStub(wrapper, 'FlotoDropdownPicker').exists()).toBe(true)
    })

    it('renders FlotoDropdownPicker for inputType "slaStatus"', () => {
      const wrapper = factory({ inputType: 'slaStatus' })
      expect(findStub(wrapper, 'FlotoDropdownPicker').exists()).toBe(true)
    })

    it('renders FlotoDropdownPicker for inputType "mobileDeviceType"', () => {
      const wrapper = factory({ inputType: 'mobileDeviceType' })
      expect(findStub(wrapper, 'FlotoDropdownPicker').exists()).toBe(true)
    })

    it('renders FlotoDropdownPicker for inputType "returnableType"', () => {
      const wrapper = factory({ inputType: 'returnableType' })
      expect(findStub(wrapper, 'FlotoDropdownPicker').exists()).toBe(true)
    })

    it('renders FlotoDropdownPicker for inputType "aiSentiment"', () => {
      const wrapper = factory({ inputType: 'aiSentiment' })
      expect(findStub(wrapper, 'FlotoDropdownPicker').exists()).toBe(true)
    })

    it('renders FlotoDropdownPicker for inputType "nature_of_problem"', () => {
      const wrapper = factory({ inputType: 'nature_of_problem' })
      expect(findStub(wrapper, 'FlotoDropdownPicker').exists()).toBe(true)
    })

    it('renders FlotoDropdownPicker for inputType "eoslStatus"', () => {
      const wrapper = factory({ inputType: 'eoslStatus' })
      expect(findStub(wrapper, 'FlotoDropdownPicker').exists()).toBe(true)
    })

    it('renders FlotoDropdownPicker for "boolean" with useBooleanDropdown', () => {
      const wrapper = factory({ inputType: 'boolean', useBooleanDropdown: true })
      expect(findStub(wrapper, 'FlotoDropdownPicker').exists()).toBe(true)
    })
  })

  // ────────────────────────────────────────────────────────────
  // Globally registered Floto pickers
  // ────────────────────────────────────────────────────────────
  describe('globally registered Floto pickers', () => {
    it('renders FlotoPriorityPicker for inputType "priority"', () => {
      const wrapper = factory({ inputType: 'priority' })
      expect(findStub(wrapper, 'FlotoPriorityPicker').exists()).toBe(true)
    })

    it('renders FlotoStatusPicker for inputType "status"', () => {
      const wrapper = factory({ inputType: 'status' })
      expect(findStub(wrapper, 'FlotoStatusPicker').exists()).toBe(true)
    })

    it('renders FlotoTimeZonePicker for inputType "timezone"', () => {
      const wrapper = factory({ inputType: 'timezone' })
      expect(findStub(wrapper, 'FlotoTimeZonePicker').exists()).toBe(true)
    })

    it('renders FlotoImpactPicker for inputType "impact"', () => {
      const wrapper = factory({ inputType: 'impact' })
      expect(findStub(wrapper, 'FlotoImpactPicker').exists()).toBe(true)
    })

    it('renders FlotoUrgencyPicker for inputType "urgency"', () => {
      const wrapper = factory({ inputType: 'urgency' })
      expect(findStub(wrapper, 'FlotoUrgencyPicker').exists()).toBe(true)
    })

    it('renders FlotoLocationPicker for inputType "location"', () => {
      const wrapper = factory({ inputType: 'location' })
      expect(findStub(wrapper, 'FlotoLocationPicker').exists()).toBe(true)
    })

    it('renders FlotoRolePicker for inputType "role"', () => {
      const wrapper = factory({ inputType: 'role' })
      expect(findStub(wrapper, 'FlotoRolePicker').exists()).toBe(true)
    })

    it('renders FlotoAssetTypePicker for inputType "assetType"', () => {
      const wrapper = factory({ inputType: 'assetType' })
      expect(findStub(wrapper, 'FlotoAssetTypePicker').exists()).toBe(true)
    })

    it('renders FlotoCITypePicker for inputType "ciType"', () => {
      const wrapper = factory({ inputType: 'ciType' })
      expect(findStub(wrapper, 'FlotoCITypePicker').exists()).toBe(true)
    })

    it('renders FlotoDepartmentPicker for inputType "department"', () => {
      const wrapper = factory({ inputType: 'department' })
      expect(findStub(wrapper, 'FlotoDepartmentPicker').exists()).toBe(true)
    })

    it('renders FlotoSupportLevelPicker for inputType "supportLevel"', () => {
      const wrapper = factory({ inputType: 'supportLevel' })
      expect(findStub(wrapper, 'FlotoSupportLevelPicker').exists()).toBe(true)
    })

    it('renders FlotoUCEscalationLevelPicker for inputType "resolutionDueLevel"', () => {
      const wrapper = factory({ inputType: 'resolutionDueLevel' })
      expect(findStub(wrapper, 'FlotoUCEscalationLevelPicker').exists()).toBe(true)
    })

    it('renders FlotoUCResponseEscalationLevelPicker for inputType "responseDueLevel"', () => {
      const wrapper = factory({ inputType: 'responseDueLevel' })
      expect(findStub(wrapper, 'FlotoUCResponseEscalationLevelPicker').exists()).toBe(true)
    })

    it('renders FlotoSourcePicker for inputType "source"', () => {
      const wrapper = factory({ inputType: 'source' })
      expect(findStub(wrapper, 'FlotoSourcePicker').exists()).toBe(true)
    })

    it('renders FlotoTechnicianPicker for inputType "technician"', () => {
      const wrapper = factory({ inputType: 'technician' })
      expect(findStub(wrapper, 'FlotoTechnicianPicker').exists()).toBe(true)
    })

    it('renders FlotoTechnicianPicker for inputType "change_implementor"', () => {
      const wrapper = factory({ inputType: 'change_implementor' })
      expect(findStub(wrapper, 'FlotoTechnicianPicker').exists()).toBe(true)
    })

    it('renders FlotoTechnicianPicker for inputType "change_manager"', () => {
      const wrapper = factory({ inputType: 'change_manager' })
      expect(findStub(wrapper, 'FlotoTechnicianPicker').exists()).toBe(true)
    })

    it('renders FlotoTechnicianPicker for inputType "change_reviewer"', () => {
      const wrapper = factory({ inputType: 'change_reviewer' })
      expect(findStub(wrapper, 'FlotoTechnicianPicker').exists()).toBe(true)
    })

    it('renders FlotoBusinessServicePicker for inputType "businessService"', () => {
      const wrapper = factory({ inputType: 'businessService' })
      expect(findStub(wrapper, 'FlotoBusinessServicePicker').exists()).toBe(true)
    })

    it('renders FlotoBusinessServicePicker for inputType "affectedServices"', () => {
      const wrapper = factory({ inputType: 'affectedServices' })
      expect(findStub(wrapper, 'FlotoBusinessServicePicker').exists()).toBe(true)
    })

    it('renders FlotoTaskTypePicker for inputType "task_type"', () => {
      const wrapper = factory({ inputType: 'task_type' })
      expect(findStub(wrapper, 'FlotoTaskTypePicker').exists()).toBe(true)
    })

    it('renders FlotoTaskTypePicker for inputType "taskType"', () => {
      const wrapper = factory({ inputType: 'taskType' })
      expect(findStub(wrapper, 'FlotoTaskTypePicker').exists()).toBe(true)
    })

    it('renders FlotoTagsPicker for inputType "tags" outside workflow', () => {
      const wrapper = factory({ inputType: 'tags' })
      expect(findStub(wrapper, 'FlotoTagsPicker').exists()).toBe(true)
      expect(findStub(wrapper, 'FlotoTagsInput').exists()).toBe(false)
    })

    it('renders FlotoTagsInput for inputType "tags" with use-new-tags-input', () => {
      const wrapper = factory({ inputType: 'tags', 'use-new-tags-input': true })
      expect(findStub(wrapper, 'FlotoTagsInput').exists()).toBe(true)
      expect(findStub(wrapper, 'FlotoTagsPicker').exists()).toBe(false)
    })

    it('renders FlotoTagsPicker for inputType "multiStringValue" outside workflow', () => {
      const wrapper = factory({ inputType: 'multiStringValue' })
      expect(findStub(wrapper, 'FlotoTagsPicker').exists()).toBe(true)
      expect(findStub(wrapper, 'FlotoTagsInput').exists()).toBe(false)
    })

    it('renders FlotoTagsInput for inputType "multiStringValue" with use-new-tags-input', () => {
      const wrapper = factory({ inputType: 'multiStringValue', 'use-new-tags-input': true })
      expect(findStub(wrapper, 'FlotoTagsInput').exists()).toBe(true)
      expect(findStub(wrapper, 'FlotoTagsPicker').exists()).toBe(false)
    })

    it('renders FlotoTagsPicker for inputType "emails" outside workflow', () => {
      const wrapper = factory({ inputType: 'emails' })
      expect(findStub(wrapper, 'FlotoTagsPicker').exists()).toBe(true)
      expect(findStub(wrapper, 'FlotoTagsInput').exists()).toBe(false)
    })

    it('renders FlotoTagsInput for inputType "emails" with use-new-tags-input', () => {
      const wrapper = factory({ inputType: 'emails', 'use-new-tags-input': true })
      expect(findStub(wrapper, 'FlotoTagsInput').exists()).toBe(true)
      expect(findStub(wrapper, 'FlotoTagsPicker').exists()).toBe(false)
    })

    it('renders FlotoTagsPicker for inputType "ccemail" outside workflow', () => {
      const wrapper = factory({ inputType: 'ccemail' })
      expect(findStub(wrapper, 'FlotoTagsPicker').exists()).toBe(true)
      expect(findStub(wrapper, 'FlotoTagsInput').exists()).toBe(false)
    })

    it('renders FlotoTagsInput for inputType "ccemail" with use-new-tags-input', () => {
      const wrapper = factory({ inputType: 'ccemail', 'use-new-tags-input': true })
      expect(findStub(wrapper, 'FlotoTagsInput').exists()).toBe(true)
      expect(findStub(wrapper, 'FlotoTagsPicker').exists()).toBe(false)
    })

    it('renders FlotoTechnicianGroupPicker for inputType "technicianGroup"', () => {
      const wrapper = factory({ inputType: 'technicianGroup' })
      expect(findStub(wrapper, 'FlotoTechnicianGroupPicker').exists()).toBe(true)
    })

    it('renders FlotoTechnicianGroupPicker for inputType "technician_group"', () => {
      const wrapper = factory({ inputType: 'technician_group' })
      expect(findStub(wrapper, 'FlotoTechnicianGroupPicker').exists()).toBe(true)
    })

    it('renders FlotoRequesterPicker for inputType "requester"', () => {
      const wrapper = factory({ inputType: 'requester' })
      expect(findStub(wrapper, 'FlotoRequesterPicker').exists()).toBe(true)
    })

    it('renders FlotoRequesterPicker for inputType "requesterid"', () => {
      const wrapper = factory({ inputType: 'requesterid' })
      expect(findStub(wrapper, 'FlotoRequesterPicker').exists()).toBe(true)
    })

    it('renders FlotoRequesterPicker for inputType "requesterEmail"', () => {
      const wrapper = factory({ inputType: 'requesterEmail' })
      expect(findStub(wrapper, 'FlotoRequesterPicker').exists()).toBe(true)
    })

    it('renders FlotoRequesterGroupPicker for inputType "requester_group"', () => {
      const wrapper = factory({ inputType: 'requester_group' })
      expect(findStub(wrapper, 'FlotoRequesterGroupPicker').exists()).toBe(true)
    })

    it('renders FlotoRequesterGroupPicker for inputType "requesterGroup"', () => {
      const wrapper = factory({ inputType: 'requesterGroup' })
      expect(findStub(wrapper, 'FlotoRequesterGroupPicker').exists()).toBe(true)
    })

    it('renders FlotoCategoryPicker for inputType "swCategory"', () => {
      const wrapper = factory({ inputType: 'swCategory' })
      expect(findStub(wrapper, 'FlotoCategoryPicker').exists()).toBe(true)
    })

    it('renders FlotoCategoryPicker for inputType "category"', () => {
      const wrapper = factory({ inputType: 'category' })
      expect(findStub(wrapper, 'FlotoCategoryPicker').exists()).toBe(true)
    })

    it('renders FlotoServiceCategoryPicker for inputType "service_category"', () => {
      const wrapper = factory({ inputType: 'service_category' })
      expect(findStub(wrapper, 'FlotoServiceCategoryPicker').exists()).toBe(true)
    })

    it('renders FlotoAttachment for inputType "attachment"', () => {
      const wrapper = factory({ inputType: 'attachment' })
      expect(findStub(wrapper, 'FlotoAttachment').exists()).toBe(true)
    })

    it('renders FlotoAttachment for inputType "attachmentField"', () => {
      const wrapper = factory({ inputType: 'attachmentField' })
      expect(findStub(wrapper, 'FlotoAttachment').exists()).toBe(true)
    })

    it('renders FlotoApprovalStatusPicker for inputType "approvalStatus"', () => {
      const wrapper = factory({ inputType: 'approvalStatus' })
      expect(findStub(wrapper, 'FlotoApprovalStatusPicker').exists()).toBe(true)
    })

    it('renders FlotoRiskTypePicker for "riskType" with CHANGE module', () => {
      const wrapper = factory({ inputType: 'riskType' }, { 'module-name': 'change' })
      expect(findStub(wrapper, 'FlotoRiskTypePicker').exists()).toBe(true)
    })

    it('renders FlotoRiskTypePicker for "risk_type" with CHANGE module', () => {
      const wrapper = factory({ inputType: 'risk_type' }, { 'module-name': 'change' })
      expect(findStub(wrapper, 'FlotoRiskTypePicker').exists()).toBe(true)
    })

    it('renders FlotoChangeTypePicker for inputType "changeType"', () => {
      const wrapper = factory({ inputType: 'changeType' })
      expect(findStub(wrapper, 'FlotoChangeTypePicker').exists()).toBe(true)
    })

    it('renders FlotoChangeTypePicker for inputType "change_type"', () => {
      const wrapper = factory({ inputType: 'change_type' })
      expect(findStub(wrapper, 'FlotoChangeTypePicker').exists()).toBe(true)
    })

    it('renders FlotoProjectTypePicker for inputType "projectType"', () => {
      const wrapper = factory({ inputType: 'projectType' })
      expect(findStub(wrapper, 'FlotoProjectTypePicker').exists()).toBe(true)
    })

    it('renders FlotoReasonTypePicker for "reasonType" with CHANGE module', () => {
      const wrapper = factory({ inputType: 'reasonType' }, { 'module-name': 'change' })
      expect(findStub(wrapper, 'FlotoReasonTypePicker').exists()).toBe(true)
    })

    it('renders FlotoReasonTypePicker for "reason_type" with CHANGE module', () => {
      const wrapper = factory({ inputType: 'reason_type' }, { 'module-name': 'change' })
      expect(findStub(wrapper, 'FlotoReasonTypePicker').exists()).toBe(true)
    })

    it('renders FlotoEstimatedTimePicker for inputType "estimatedTime"', () => {
      const wrapper = factory({ inputType: 'estimatedTime' })
      expect(findStub(wrapper, 'FlotoEstimatedTimePicker').exists()).toBe(true)
    })

    // Bug 39xxx: workflow Add Task node sets `show-estimated-time-with-unit` to true.
    // Pre-fix, Vue 3 ignored this attr and always rendered the plain picker, dropping
    // timeUnit from the saved payload. Post-fix mirrors Vue 2: with-unit branch binds
    // the scalar value (selectedValue.value) + a separate time-unit v-model.
    it('binds modelValue to the whole object for "estimatedTime" WITHOUT show-estimated-time-with-unit', () => {
      const wrapper = factory({
        inputType: 'estimatedTime',
        value: { value: 2, timeUnit: 'hours' },
      })
      const picker = wrapper.findComponent({ name: 'FlotoEstimatedTimePicker' })
      expect(picker.exists()).toBe(true)
      expect(picker.props('modelValue')).toEqual({ value: 2, timeUnit: 'hours' })
    })

    it('binds modelValue to selectedValue.value for "estimatedTime" WITH show-estimated-time-with-unit (workflow add-task)', () => {
      const wrapper = factory(
        { inputType: 'estimatedTime', value: { value: 2, timeUnit: 'hours' } },
        { 'show-estimated-time-with-unit': true }
      )
      const picker = wrapper.findComponent({ name: 'FlotoEstimatedTimePicker' })
      expect(picker.exists()).toBe(true)
      expect(picker.props('modelValue')).toBe(2)
    })

    it('renders FlotoDaytimePicker for inputType "duration"', () => {
      const wrapper = factory({ inputType: 'duration' })
      expect(findStub(wrapper, 'FlotoDaytimePicker').exists()).toBe(true)
    })

    it('renders FlotoEstimatedTimePicker for inputType "notifyBeforeHours"', () => {
      const wrapper = factory({
        inputType: 'notifyBeforeHours',
        value: { value: 5, timeUnit: 'hours' },
      })
      expect(findStub(wrapper, 'FlotoEstimatedTimePicker').exists()).toBe(true)
    })

    it('binds modelValue to selectedValue.value for "notifyBeforeHours" (regression guard)', () => {
      const wrapper = factory({
        inputType: 'notifyBeforeHours',
        value: { value: 5, timeUnit: 'hours' },
      })
      const picker = wrapper.findComponent({ name: 'FlotoEstimatedTimePicker' })
      expect(picker.exists()).toBe(true)
      expect(picker.props('modelValue')).toBe(5)
    })

    it('renders FlotoDatePicker for inputType "dateTime" with unsupported operator', () => {
      const wrapper = factory({ inputType: 'dateTime', operator: 'equals' })
      expect(findStub(wrapper, 'FlotoDatePicker').exists()).toBe(true)
    })

    it('renders FlotoDatePicker for inputType "date" with unsupported operator', () => {
      const wrapper = factory({ inputType: 'date', operator: 'equals' })
      expect(findStub(wrapper, 'FlotoDatePicker').exists()).toBe(true)
    })

    it('renders FlotoTargetEnvironmentPicker for inputType "targetEnvironment"', () => {
      const wrapper = factory({ inputType: 'targetEnvironment' })
      expect(findStub(wrapper, 'FlotoTargetEnvironmentPicker').exists()).toBe(true)
    })

    it('renders FlotoTargetEnvironmentPicker for inputType "target_environment"', () => {
      const wrapper = factory({ inputType: 'target_environment' })
      expect(findStub(wrapper, 'FlotoTargetEnvironmentPicker').exists()).toBe(true)
    })

    it('renders FlotoTemplatePicker for inputType "template"', () => {
      const wrapper = factory({ inputType: 'template' })
      expect(findStub(wrapper, 'FlotoTemplatePicker').exists()).toBe(true)
    })

    it('renders FlotoModuleSelector for inputType "approvalModuleSelector"', () => {
      const wrapper = factory({
        inputType: 'approvalModuleSelector',
        options: [{ key: 'request' }],
      })
      expect(findStub(wrapper, 'FlotoModuleSelector').exists()).toBe(true)
    })

    it('renders FlotoUserGroupPicker for inputType "userGroup"', () => {
      const wrapper = factory({ inputType: 'userGroup' })
      expect(findStub(wrapper, 'FlotoUserGroupPicker').exists()).toBe(true)
    })

    it('renders FlotoUserGroupPicker for inputType "user_group"', () => {
      const wrapper = factory({ inputType: 'user_group' })
      expect(findStub(wrapper, 'FlotoUserGroupPicker').exists()).toBe(true)
    })

    it('renders FlotoTransitionModelPicker for inputType "transitionModel"', () => {
      const wrapper = factory({ inputType: 'transitionModel' })
      expect(findStub(wrapper, 'FlotoTransitionModelPicker').exists()).toBe(true)
    })
  })

  // ────────────────────────────────────────────────────────────
  // Locally imported pickers
  // ────────────────────────────────────────────────────────────
  describe('locally imported pickers', () => {
    it('renders FeedbackPicker for inputType "feedback"', () => {
      const wrapper = factory({ inputType: 'feedback' })
      expect(wrapper.findComponent({ name: 'FeedbackPicker' }).exists()).toBe(true)
    })

    it('renders AssetMovementTypePicker for inputType "movementType"', () => {
      const wrapper = factory({ inputType: 'movementType' })
      expect(wrapper.findComponent({ name: 'AssetMovementTypePicker' }).exists()).toBe(true)
    })

    it('renders AssetConditionPicker for inputType "assetCondition"', () => {
      const wrapper = factory({ inputType: 'assetCondition' })
      expect(wrapper.findComponent({ name: 'AssetConditionPicker' }).exists()).toBe(true)
    })

    it('renders AssetMovementStatusPicker for inputType "assetMovementStatus"', () => {
      const wrapper = factory({ inputType: 'assetMovementStatus' })
      expect(wrapper.findComponent({ name: 'AssetMovementStatusPicker' }).exists()).toBe(true)
    })

    it('renders ProductPicker for inputType "product"', () => {
      const wrapper = factory({ inputType: 'product' })
      expect(wrapper.findComponent({ name: 'ProductPicker' }).exists()).toBe(true)
    })

    it('renders VendorPicker for inputType "vendor"', () => {
      const wrapper = factory({ inputType: 'vendor' })
      expect(wrapper.findComponent({ name: 'VendorPicker' }).exists()).toBe(true)
    })

    it('renders RemoteOfficePicker for inputType "remoteOffice"', () => {
      const wrapper = factory({ inputType: 'remoteOffice' })
      expect(wrapper.findComponent({ name: 'RemoteOfficePicker' }).exists()).toBe(true)
    })

    it('renders OriginPicker for inputType "objectOrigin"', () => {
      const wrapper = factory({ inputType: 'objectOrigin' })
      expect(wrapper.findComponent({ name: 'OriginPicker' }).exists()).toBe(true)
    })

    it('renders FolderPicker for inputType "objectGroup"', () => {
      const wrapper = factory({ inputType: 'objectGroup' })
      expect(wrapper.findComponent({ name: 'FolderPicker' }).exists()).toBe(true)
    })

    it('renders GlCodePicker for inputType "glCode"', () => {
      const wrapper = factory({ inputType: 'glCode' })
      expect(wrapper.findComponent({ name: 'GlCodePicker' }).exists()).toBe(true)
    })

    it('renders CompanyPicker for inputType "company"', () => {
      const wrapper = factory({ inputType: 'company' })
      expect(wrapper.findComponent({ name: 'CompanyPicker' }).exists()).toBe(true)
    })

    it('renders CostCenterPicker for inputType "costCenter"', () => {
      const wrapper = factory({ inputType: 'costCenter' })
      expect(wrapper.findComponent({ name: 'CostCenterPicker' }).exists()).toBe(true)
    })

    it('renders AssetGroupPicker for inputType "assetGroup"', () => {
      const wrapper = factory({ inputType: 'assetGroup' })
      expect(wrapper.findComponent({ name: 'AssetGroupPicker' }).exists()).toBe(true)
    })

    it('renders AssetGroupPicker for inputType "ciGroup"', () => {
      const wrapper = factory({ inputType: 'ciGroup' })
      expect(wrapper.findComponent({ name: 'AssetGroupPicker' }).exists()).toBe(true)
    })

    it('renders SoftwareTypePicker for inputType "softwareType"', () => {
      const wrapper = factory({ inputType: 'softwareType' })
      expect(wrapper.findComponent({ name: 'SoftwareTypePicker' }).exists()).toBe(true)
    })

    it('renders ManufacturerPicker for inputType "manufacturer"', () => {
      const wrapper = factory({ inputType: 'manufacturer' })
      expect(wrapper.findComponent({ name: 'ManufacturerPicker' }).exists()).toBe(true)
    })

    it('renders SoftwareLicenseTypePicker for inputType "softwareLicenceType"', () => {
      const wrapper = factory({ inputType: 'softwareLicenceType' })
      expect(wrapper.findComponent({ name: 'SoftwareLicenseTypePicker' }).exists()).toBe(true)
    })

    it('renders BytesPicker for inputType "bytes"', () => {
      const wrapper = factory({ inputType: 'bytes' })
      expect(wrapper.findComponent({ name: 'BytesPicker' }).exists()).toBe(true)
    })

    it('renders HertzPicker for inputType "hz"', () => {
      const wrapper = factory({ inputType: 'hz' })
      expect(wrapper.findComponent({ name: 'HertzPicker' }).exists()).toBe(true)
    })

    it('renders AssetPickerDrawer for inputType "softwareSuite"', () => {
      const wrapper = factory({ inputType: 'softwareSuite' })
      expect(wrapper.findComponent({ name: 'AssetPickerDrawer' }).exists()).toBe(true)
    })

    it('renders AssetPickerDrawer for inputType "hardwareAssetPicker"', () => {
      const wrapper = factory({ inputType: 'hardwareAssetPicker' })
      expect(wrapper.findComponent({ name: 'AssetPickerDrawer' }).exists()).toBe(true)
    })

    it('renders AssetPickerDrawer for inputType "assetHardware"', () => {
      const wrapper = factory({ inputType: 'assetHardware' })
      expect(wrapper.findComponent({ name: 'AssetPickerDrawer' }).exists()).toBe(true)
    })

    it('renders ContractStatusPicker for inputType "contractStatus"', () => {
      const wrapper = factory({ inputType: 'contractStatus' })
      expect(wrapper.findComponent({ name: 'ContractStatusPicker' }).exists()).toBe(true)
    })

    it('renders ProjectStatusPicker for inputType "projectStatus"', () => {
      const wrapper = factory({ inputType: 'projectStatus' })
      expect(wrapper.findComponent({ name: 'ProjectStatusPicker' }).exists()).toBe(true)
    })

    it('renders ContractPicker for inputType "contract"', () => {
      const wrapper = factory({ inputType: 'contract' })
      expect(wrapper.findComponent({ name: 'ContractPicker' }).exists()).toBe(true)
    })

    it('renders ContractTypePicker for inputType "contractType"', () => {
      const wrapper = factory({ inputType: 'contractType' })
      expect(wrapper.findComponent({ name: 'ContractTypePicker' }).exists()).toBe(true)
    })

    it('renders ComputerGroupPicker for inputType "computer_group"', () => {
      const wrapper = factory({ inputType: 'computer_group' })
      expect(wrapper.findComponent({ name: 'ComputerGroupPicker' }).exists()).toBe(true)
    })

    it('renders ManageBaselinePicker for inputType "associatedBaseline"', () => {
      const wrapper = factory({ inputType: 'associatedBaseline' })
      expect(wrapper.findComponent({ name: 'ManageBaselinePicker' }).exists()).toBe(true)
    })

    it('renders DeploymentPolicyPicker for inputType "deploymentPolicy"', () => {
      const wrapper = factory({ inputType: 'deploymentPolicy' })
      expect(wrapper.findComponent({ name: 'DeploymentPolicyPicker' }).exists()).toBe(true)
    })

    it('renders ArchitecturePicker for inputType "architecture"', () => {
      const wrapper = factory({ inputType: 'architecture' })
      expect(wrapper.findComponent({ name: 'ArchitecturePicker' }).exists()).toBe(true)
    })

    it('renders IncommingEmailConfigPicker for inputType "emailReadConfig"', () => {
      const wrapper = factory({ inputType: 'emailReadConfig' })
      expect(wrapper.findComponent({ name: 'IncommingEmailConfigPicker' }).exists()).toBe(true)
    })

    it('renders OsApplicationPicker for inputType "osapplication"', () => {
      const wrapper = factory({ inputType: 'osapplication' })
      expect(wrapper.findComponent({ name: 'OsApplicationPicker' }).exists()).toBe(true)
    })

    it('renders RegistryTemplatePicker for inputType "registry_template"', () => {
      const wrapper = factory({ inputType: 'registry_template' })
      expect(wrapper.findComponent({ name: 'RegistryTemplatePicker' }).exists()).toBe(true)
    })

    it('renders PackagesPicker for inputType "packages"', () => {
      const wrapper = factory({ inputType: 'packages' })
      expect(wrapper.findComponent({ name: 'PackagesPicker' }).exists()).toBe(true)
    })

    it('renders TimePickerCalender for inputType "durationCalender"', () => {
      const wrapper = factory({ inputType: 'durationCalender' })
      expect(wrapper.findComponent({ name: 'TimePickerCalender' }).exists()).toBe(true)
    })

    it('renders TreePicker for inputType "dependent"', () => {
      const wrapper = factory({ inputType: 'dependent', options: [] })
      expect(wrapper.findComponent({ name: 'TreePicker' }).exists()).toBe(true)
    })

    it('renders DatetimeValueInput for "dateTime" with supported operator', () => {
      const wrapper = factory({ inputType: 'dateTime', operator: 'between' })
      expect(wrapper.findComponent({ name: 'DatetimeValueInput' }).exists()).toBe(true)
    })

    it('renders DatetimeValueInput for "date" with supported operator', () => {
      const wrapper = factory({ inputType: 'date', operator: 'between' })
      expect(wrapper.findComponent({ name: 'DatetimeValueInput' }).exists()).toBe(true)
    })

    it('renders DatetimeValueInput for "dateTime" with no operator', () => {
      const wrapper = factory({ inputType: 'dateTime' })
      expect(wrapper.findComponent({ name: 'DatetimeValueInput' }).exists()).toBe(true)
    })

    it('renders DateVariablePicker for inputType "dateVariable"', () => {
      const wrapper = factory({ inputType: 'dateVariable', options: [] })
      expect(wrapper.findComponent({ name: 'DateVariablePicker' }).exists()).toBe(true)
    })

    it('renders DateVariablePicker for inputType "dateTimeVariable"', () => {
      const wrapper = factory({ inputType: 'dateTimeVariable', options: [] })
      expect(wrapper.findComponent({ name: 'DateVariablePicker' }).exists()).toBe(true)
    })

    it('renders CurrencyPicker for inputType "currency"', () => {
      const wrapper = factory({ inputType: 'currency' })
      expect(wrapper.findComponent({ name: 'CurrencyPicker' }).exists()).toBe(true)
    })

    it('renders SupportPortalPicker for inputType "supportPortal"', () => {
      const wrapper = factory({ inputType: 'supportPortal' })
      expect(wrapper.findComponent({ name: 'SupportPortalPicker' }).exists()).toBe(true)
    })

    it('renders SsoConfigPicker for inputType "ssoConfig"', () => {
      const wrapper = factory({ inputType: 'ssoConfig' })
      expect(wrapper.findComponent({ name: 'SsoConfigPicker' }).exists()).toBe(true)
    })

    it('renders FlotoRichEditor for inputType "richtextarea"', () => {
      const wrapper = factory({ inputType: 'richtextarea' })
      expect(wrapper.findComponent({ name: 'FlotoRichEditor' }).exists()).toBe(true)
    })

    it('renders ServiceCatalogPicker for inputType "service_catalog"', () => {
      const wrapper = factory({ inputType: 'service_catalog' })
      expect(wrapper.findComponent({ name: 'ServiceCatalogPicker' }).exists()).toBe(true)
    })

    it('renders LeaveTypePicker for inputType "leaveType"', () => {
      const wrapper = factory({ inputType: 'leaveType' })
      expect(wrapper.findComponent({ name: 'LeaveTypePicker' }).exists()).toBe(true)
    })

    it('renders TaskDependencyStagePicker for inputType "taskDependencyStage"', () => {
      const wrapper = factory({ inputType: 'taskDependencyStage' })
      expect(wrapper.findComponent({ name: 'TaskDependencyStagePicker' }).exists()).toBe(true)
    })

    it('renders PatchTypePicker for inputType "patchType"', () => {
      const wrapper = factory({ inputType: 'patchType' })
      expect(wrapper.findComponent({ name: 'PatchTypePicker' }).exists()).toBe(true)
    })

    it('renders MessengerAppConfigPicker for inputType "facebookMessengerAppConfig"', () => {
      const wrapper = factory({ inputType: 'facebookMessengerAppConfig' })
      expect(wrapper.findComponent({ name: 'MessengerAppConfigPicker' }).exists()).toBe(true)
    })

    it('renders PollerConfigPicker for inputType "poller"', () => {
      const wrapper = factory({ inputType: 'poller' })
      expect(wrapper.findComponent({ name: 'PollerConfigPicker' }).exists()).toBe(true)
    })

    it('renders credentialProfilePicker for inputType "credentialProfile"', () => {
      const wrapper = factory({ inputType: 'credentialProfile' })
      expect(wrapper.findComponent({ name: 'credentialProfilePicker' }).exists()).toBe(true)
    })

    it('renders FileServerPicker for inputType "fileServer"', () => {
      const wrapper = factory({ inputType: 'fileServer' })
      expect(wrapper.findComponent({ name: 'FileServerPicker' }).exists()).toBe(true)
    })

    // The search filter and the workflow user-action both reach the access scope picker here.
    it.each(['access_scopes', 'accessScopes'])(
      'renders AccessScopePicker for inputType "%s"',
      (inputType) => {
        const wrapper = factory({ inputType })
        expect(wrapper.findComponent({ name: 'AccessScopePicker' }).exists()).toBe(true)
      }
    )

    it('binds the value to the access scope picker', () => {
      const wrapper = factory({ inputType: 'access_scopes', modelValue: [3, 4] })
      expect(wrapper.findComponent({ name: 'AccessScopePicker' }).props('modelValue')).toEqual([
        3, 4,
      ])
    })

    // The per-module scope input types are gone: one unified access scope replaced them.
    it.each(['custom_scope_configs', 'asset_custom_scope_configs'])(
      'renders no scope picker for the retired inputType "%s"',
      (inputType) => {
        const wrapper = factory({ inputType })
        expect(wrapper.findComponent({ name: 'AccessScopePicker' }).exists()).toBe(false)
      }
    )

    it('renders WarrantySyncPicker for inputType "warrantySync"', () => {
      const wrapper = factory({ inputType: 'warrantySync' })
      expect(wrapper.findComponent({ name: 'WarrantySyncPicker' }).exists()).toBe(true)
    })

    it('renders ProjectRiskTypePicker for "riskType" with PROJECT module', () => {
      const wrapper = factory({ inputType: 'riskType' }, { 'module-name': 'project' })
      expect(wrapper.findComponent({ name: 'ProjectRiskTypePicker' }).exists()).toBe(true)
    })

    it('renders ReleaseRiskTypePicker for "riskType" with RELEASE module', () => {
      const wrapper = factory({ inputType: 'riskType' }, { 'module-name': 'release' })
      expect(wrapper.findComponent({ name: 'ReleaseRiskTypePicker' }).exists()).toBe(true)
    })

    it('renders ReleaseTypePicker for inputType "releaseType"', () => {
      const wrapper = factory({ inputType: 'releaseType' })
      expect(wrapper.findComponent({ name: 'ReleaseTypePicker' }).exists()).toBe(true)
    })

    it('renders ReleaseReasonTypePicker for "reasonType" with RELEASE module', () => {
      const wrapper = factory({ inputType: 'reasonType' }, { 'module-name': 'release' })
      expect(wrapper.findComponent({ name: 'ReleaseReasonTypePicker' }).exists()).toBe(true)
    })

    it('renders TechnicianFromPicker for inputType "technician_from"', () => {
      const wrapper = factory({ inputType: 'technician_from' })
      expect(wrapper.findComponent({ name: 'TechnicianFromPicker' }).exists()).toBe(true)
    })
  })

  // ────────────────────────────────────────────────────────────
  // MSwitch for boolean / known_error
  // ────────────────────────────────────────────────────────────
  describe('boolean / switch inputs', () => {
    it('renders MSwitch for inputType "boolean" (without useBooleanDropdown)', () => {
      const wrapper = factory({ inputType: 'boolean' })
      expect(findStub(wrapper, 'MSwitch').exists()).toBe(true)
    })

    it('renders MSwitch for inputType "known_error"', () => {
      const wrapper = factory({ inputType: 'known_error' })
      expect(findStub(wrapper, 'MSwitch').exists()).toBe(true)
    })
  })

  // ────────────────────────────────────────────────────────────
  // MInput for number type
  // ────────────────────────────────────────────────────────────
  describe('number input', () => {
    it('renders MInput for inputType "number"', () => {
      const wrapper = factory({ inputType: 'number' })
      expect(findStub(wrapper, 'MInput').exists()).toBe(true)
    })

    it('sets precision to 0 for integer valueType', () => {
      const wrapper = factory({ inputType: 'number', valueType: 'integer' })
      const input = findStub(wrapper, 'MInput')
      expect(input.attributes('precision')).toBe('0')
    })

    it('sets precision to 0 for long valueType', () => {
      const wrapper = factory({ inputType: 'number', valueType: 'long' })
      const input = findStub(wrapper, 'MInput')
      expect(input.attributes('precision')).toBe('0')
    })

    it('sets precision to 2 for non-integer valueType', () => {
      const wrapper = factory({ inputType: 'number', valueType: 'float' })
      const input = findStub(wrapper, 'MInput')
      expect(input.attributes('precision')).toBe('2')
    })

    it('sets step to 1 for integer valueType', () => {
      const wrapper = factory({ inputType: 'number', valueType: 'integer' })
      const input = findStub(wrapper, 'MInput')
      expect(input.attributes('step')).toBe('1')
    })

    it('sets step to 0.01 for non-integer valueType', () => {
      const wrapper = factory({ inputType: 'number', valueType: 'string' })
      const input = findStub(wrapper, 'MInput')
      expect(input.attributes('step')).toBe('0.01')
    })

    it('sets type to "number"', () => {
      const wrapper = factory({ inputType: 'number' })
      const input = findStub(wrapper, 'MInput')
      expect(input.attributes('type')).toBe('number')
    })

    it('sets min to 0', () => {
      const wrapper = factory({ inputType: 'number' })
      const input = findStub(wrapper, 'MInput')
      expect(input.attributes('min')).toBe('0')
    })
  })

  // ────────────────────────────────────────────────────────────
  // selectedValue computed
  // ────────────────────────────────────────────────────────────
  describe('selectedValue computed', () => {
    it('returns value prop as selectedValue getter', () => {
      const wrapper = factory({ value: 'hello' })
      expect(wrapper.vm.selectedValue).toBe('hello')
    })

    it('emits "change" when selectedValue is set', () => {
      const wrapper = factory({ value: 'old' })
      wrapper.vm.selectedValue = 'new'
      expect(wrapper.emitted('change')).toBeTruthy()
      expect(wrapper.emitted('change')[0]).toEqual(['new'])
    })

    it('returns "false" string for slaStatus when value is false', () => {
      const wrapper = factory({ inputType: 'slaStatus', value: false })
      expect(wrapper.vm.selectedValue).toBe('false')
    })

    it('returns "false" string for slaStatus when value is "false"', () => {
      const wrapper = factory({ inputType: 'slaStatus', value: 'false' })
      expect(wrapper.vm.selectedValue).toBe('false')
    })

    it('returns actual value for slaStatus when value is truthy', () => {
      const wrapper = factory({ inputType: 'slaStatus', value: true })
      expect(wrapper.vm.selectedValue).toBe(true)
    })

    it('returns undefined when value is not provided', () => {
      const wrapper = factory()
      expect(wrapper.vm.selectedValue).toBeUndefined()
    })

    it('returns numeric value correctly', () => {
      const wrapper = factory({ value: 42 })
      expect(wrapper.vm.selectedValue).toBe(42)
    })

    it('returns array value correctly', () => {
      const wrapper = factory({ value: [1, 2, 3] })
      expect(wrapper.vm.selectedValue).toEqual([1, 2, 3])
    })
  })

  // ────────────────────────────────────────────────────────────
  // treePickerOptions computed
  // ────────────────────────────────────────────────────────────
  describe('treePickerOptions', () => {
    it('returns options for dependent inputType', () => {
      const opts = [
        { id: 1, name: 'A' },
        { id: 2, name: 'B' },
      ]
      const wrapper = factory({ inputType: 'dependent', options: opts })
      const tree = wrapper.findComponent({ name: 'TreePicker' })
      expect(tree.props('options')).toEqual(opts)
    })

    it('returns empty array for non-dependent inputType', () => {
      const wrapper = factory({ inputType: 'dropdown', options: [{ key: 1, text: 'A' }] })
      expect(wrapper.vm.treePickerOptions).toEqual([])
    })
  })

  // ────────────────────────────────────────────────────────────
  // category with asset module mapping
  // ────────────────────────────────────────────────────────────
  describe('category module mapping', () => {
    it('renders FlotoCategoryPicker for inputType "category"', () => {
      const wrapper = factory({ inputType: 'category' })
      expect(findStub(wrapper, 'FlotoCategoryPicker').exists()).toBe(true)
    })

    it('renders FlotoCategoryPicker for inputType "category" with asset module', () => {
      const wrapper = factory({ inputType: 'category' }, { 'module-name': 'asset_hardware' })
      expect(findStub(wrapper, 'FlotoCategoryPicker').exists()).toBe(true)
    })

    it('renders FlotoCategoryPicker for inputType "category" with non-asset module', () => {
      const wrapper = factory({ inputType: 'category' }, { 'module-name': 'request' })
      expect(findStub(wrapper, 'FlotoCategoryPicker').exists()).toBe(true)
    })
  })

  // ────────────────────────────────────────────────────────────
  // description + is-workflow-module → FlotoRichEditor (Gap #2 — restored from Vue 2)
  // Without the attr, 'description' inputType falls through to the default MInput.
  // With attr, workflow nodes get the rich-text editor — required for description
  // fields in workflow builder (e.g., update-action-input.vue sets this attr).
  // ────────────────────────────────────────────────────────────
  describe('description + is-workflow-module (workflow rich-text)', () => {
    it('renders FlotoRichEditor for "description" WITH is-workflow-module attr', () => {
      const wrapper = factory({ inputType: 'description' }, { 'is-workflow-module': true })
      expect(wrapper.findComponent({ name: 'FlotoRichEditor' }).exists()).toBe(true)
    })

    it('does NOT render FlotoRichEditor for "description" WITHOUT is-workflow-module attr', () => {
      const wrapper = factory({ inputType: 'description' })
      expect(wrapper.findComponent({ name: 'FlotoRichEditor' }).exists()).toBe(false)
    })
  })

  // ────────────────────────────────────────────────────────────
  // osImage → OsImagePicker (OS deployment image search filter)
  // ────────────────────────────────────────────────────────────
  describe('osImage inputType', () => {
    it('renders OsImagePicker for "osImage" inputType', () => {
      const wrapper = factory({ inputType: 'osImage' })
      expect(wrapper.findComponent({ name: 'OsImagePicker' }).exists()).toBe(true)
    })

    it('does NOT render OsImagePicker for other inputTypes', () => {
      const wrapper = factory({ inputType: 'string' })
      expect(wrapper.findComponent({ name: 'OsImagePicker' }).exists()).toBe(false)
    })
  })

  // ────────────────────────────────────────────────────────────
  // dateTime / date with operators
  // ────────────────────────────────────────────────────────────
  describe('dateTime/date with operators', () => {
    it('renders DatetimeValueInput when operator is "between"', () => {
      const wrapper = factory({ inputType: 'dateTime', operator: 'between' })
      expect(wrapper.findComponent({ name: 'DatetimeValueInput' }).exists()).toBe(true)
    })

    // Gap #3 — restored from Vue 2. When caller opts out via `hide-current-date=true`,
    // DatetimeValueInput branch must be skipped so FlotoDatePicker renders instead.
    // Consumer: workflow ExpressionInputArea.vue:76.
    it('falls through to FlotoDatePicker when hide-current-date attr is true', () => {
      const wrapper = factory(
        { inputType: 'dateTime', operator: 'between' },
        { 'hide-current-date': true }
      )
      expect(wrapper.findComponent({ name: 'DatetimeValueInput' }).exists()).toBe(false)
      expect(findStub(wrapper, 'FlotoDatePicker').exists()).toBe(true)
    })

    it('renders DatetimeValueInput when operator is "not_between"', () => {
      const wrapper = factory({ inputType: 'date', operator: 'not_between' })
      expect(wrapper.findComponent({ name: 'DatetimeValueInput' }).exists()).toBe(true)
    })

    it('renders FlotoDatePicker when operator is unsupported', () => {
      const wrapper = factory({ inputType: 'dateTime', operator: 'equals' })
      expect(findStub(wrapper, 'FlotoDatePicker').exists()).toBe(true)
    })

    it('passes showTime=true for dateTime via DatetimeValueInput', () => {
      const wrapper = factory({ inputType: 'dateTime', operator: 'between' })
      const picker = wrapper.findComponent({ name: 'DatetimeValueInput' })
      expect(picker.props('showTime')).toBe(true)
    })

    it('passes showTime=false for date via DatetimeValueInput', () => {
      const wrapper = factory({ inputType: 'date', operator: 'between' })
      const picker = wrapper.findComponent({ name: 'DatetimeValueInput' })
      expect(picker.props('showTime')).toBe(false)
    })
  })

  // ────────────────────────────────────────────────────────────
  // dateVariable showTime prop
  // ────────────────────────────────────────────────────────────
  describe('dateVariable showTime', () => {
    it('passes showTime=false for dateVariable', () => {
      const wrapper = factory({ inputType: 'dateVariable', options: [] })
      const picker = wrapper.findComponent({ name: 'DateVariablePicker' })
      expect(picker.props('showTime')).toBe(false)
    })

    it('passes showTime=true for dateTimeVariable', () => {
      const wrapper = factory({ inputType: 'dateTimeVariable', options: [] })
      const picker = wrapper.findComponent({ name: 'DateVariablePicker' })
      expect(picker.props('showTime')).toBe(true)
    })
  })

  // ────────────────────────────────────────────────────────────
  // Props defaults
  // ────────────────────────────────────────────────────────────
  describe('props defaults', () => {
    it('defaults asInput to true', () => {
      const wrapper = factory()
      expect(wrapper.props('asInput')).toBe(true)
    })

    it('defaults useBooleanDropdown to false', () => {
      const wrapper = factory()
      expect(wrapper.props('useBooleanDropdown')).toBe(false)
    })

    it('defaults valueType to "string"', () => {
      const wrapper = factory()
      expect(wrapper.props('valueType')).toBe('string')
    })

    it('defaults directInput to false', () => {
      const wrapper = factory()
      expect(wrapper.props('directInput')).toBe(false)
    })

    it('defaults options to empty array', () => {
      const wrapper = factory()
      expect(wrapper.props('options')).toEqual([])
    })

    it('defaults onlyLeafNodeSelectable to false', () => {
      const wrapper = factory()
      expect(wrapper.props('onlyLeafNodeSelectable')).toBe(false)
    })
  })

  // ────────────────────────────────────────────────────────────
  // handleSelected method
  // ────────────────────────────────────────────────────────────
  describe('handleSelected', () => {
    it('emits "selected" when called with a value', () => {
      const wrapper = factory({ inputType: 'dropdown', options: [{ key: 1, text: 'A' }] })
      wrapper.vm.handleSelected({ key: 1, text: 'A' })
      expect(wrapper.emitted('selected')).toBeTruthy()
      expect(wrapper.emitted('selected')[0]).toEqual([{ key: 1, text: 'A' }])
    })

    it('does not emit "selected" when called with null', () => {
      const wrapper = factory({ inputType: 'dropdown', options: [] })
      wrapper.vm.handleSelected(null)
      expect(wrapper.emitted('selected')).toBeFalsy()
    })

    it('does not emit "selected" when called with undefined', () => {
      const wrapper = factory({ inputType: 'dropdown', options: [] })
      wrapper.vm.handleSelected(undefined)
      expect(wrapper.emitted('selected')).toBeFalsy()
    })
  })

  // ────────────────────────────────────────────────────────────
  // assetHardware module mapping
  // ────────────────────────────────────────────────────────────
  describe('assetHardware module mapping', () => {
    it('renders AssetPickerDrawer for "assetHardware" with cmdb module', () => {
      const wrapper = factory({ inputType: 'assetHardware' }, { 'module-name': 'cmdb' })
      expect(wrapper.findComponent({ name: 'AssetPickerDrawer' }).exists()).toBe(true)
    })

    it('renders AssetPickerDrawer for "assetHardware" with non-cmdb module', () => {
      const wrapper = factory({ inputType: 'assetHardware' }, { 'module-name': 'request' })
      expect(wrapper.findComponent({ name: 'AssetPickerDrawer' }).exists()).toBe(true)
    })
  })

  // ────────────────────────────────────────────────────────────
  // objectOrigin module mapping
  // ────────────────────────────────────────────────────────────
  describe('objectOrigin sub-module mapping', () => {
    it('renders OriginPicker with sub-module-name', () => {
      const wrapper = factory(
        { inputType: 'objectOrigin' },
        { 'module-name': 'request', 'sub-module-name': 'incident' }
      )
      expect(wrapper.findComponent({ name: 'OriginPicker' }).exists()).toBe(true)
    })

    it('renders OriginPicker falling back to module-name', () => {
      const wrapper = factory({ inputType: 'objectOrigin' }, { 'module-name': 'request' })
      expect(wrapper.findComponent({ name: 'OriginPicker' }).exists()).toBe(true)
    })
  })

  describe('taskStatus', () => {
    it('renders FlotoStatusPicker for inputType "taskStatus"', () => {
      const wrapper = factory({ inputType: 'taskStatus' })
      expect(wrapper.findComponent({ name: 'FlotoStatusPicker' }).exists()).toBe(true)
    })

    // FlotoStatusPicker declares `moduleName` as a required prop and reads props.moduleName
    // to select the status list. The binding key therefore has to be `moduleName` — the old
    // test asserted only that the component rendered, so a wrong key shipped unnoticed.
    it('passes Constants.TASK to the picker as moduleName', () => {
      const wrapper = shallowMount(FlotoValueInput, {
        props: { inputType: 'taskStatus' },
        global: {
          stubs: {
            ...extraStubs,
            FlotoStatusPicker: bindingStubComponent('FlotoStatusPicker', ['moduleName']),
          },
        },
      })
      expectBound(wrapper, 'FlotoStatusPicker', 'moduleName', 'task')
    })
  })

  // ────────────────────────────────────────────────────────────
  // flotoManagedModels → FlotoModuleSelector (new branch)
  // Renders a module dropdown for Floto-managed ITSM and Asset/CI modules
  // (request, release, problem, change, asset_hardware, asset_non_it, asset_consumable, cmdb).
  // ────────────────────────────────────────────────────────────
  describe('flotoManagedModels', () => {
    it('renders FlotoModuleSelector for inputType "flotoManagedModels"', () => {
      const wrapper = factory({ inputType: 'flotoManagedModels' })
      expect(findStub(wrapper, 'FlotoModuleSelector').exists()).toBe(true)
    })

    it('limits available-modules to request/release/problem/change', () => {
      const wrapper = factory({ inputType: 'flotoManagedModels' })
      const picker = wrapper.findComponent({ name: 'FlotoModuleSelector' })
      expect(picker.props('availableModules')).toEqual([
        'request',
        'release',
        'problem',
        'change',
        'asset_hardware',
        'asset_non_it',
        'asset_consumable',
        'cmdb',
      ])
    })

    it('binds v-model (selectedValue) to the value prop', () => {
      const wrapper = factory({ inputType: 'flotoManagedModels', value: 'change' })
      const picker = wrapper.findComponent({ name: 'FlotoModuleSelector' })
      expect(picker.props('modelValue')).toBe('change')
    })

    it('emits "change" when the selected module changes', () => {
      const wrapper = factory({ inputType: 'flotoManagedModels', value: 'request' })
      wrapper.vm.selectedValue = 'problem'
      expect(wrapper.emitted('change')).toBeTruthy()
      expect(wrapper.emitted('change')[0]).toEqual(['problem'])
    })
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_MOVEMENT: 'asset_movement',
  },
}))
const availableModulesValue = { value: ['asset', 'cmdb'] }
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: availableModulesValue,
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ fetchTenantPreferences: vi.fn() }),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeMethods: () => ({ fetchAssetTypes: vi.fn() }),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeMethods: () => ({ fetchCiTypes: vi.fn() }),
}))
vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { hardware: 'hardware', non_it_asset: 'non_it_asset' },
}))
vi.mock('@modules/asset-management/helpers/asset-ci-label', () => ({
  assetCiTitle: vi.fn(() => 'Asset/CI'),
}))
vi.mock('@utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))
vi.mock('@components/data-picker/software-type-picker.vue', () => ({
  default: { template: '<div />', name: 'SoftwareTypePicker' },
}))
vi.mock('@components/email-keywords/keyword-selector.vue', () => ({
  default: { template: '<div />', name: 'KeywordSelector' },
}))
vi.mock('@components/comfirm-switch.vue', () => ({
  default: { template: '<div />', name: 'ConfirmSwitch' },
}))
vi.mock('../utils', () => ({
  getValidationRulesForReminderInterval: vi.fn(() => ({})),
}))

const mockGetTenantPrefrencesApi = vi.fn().mockResolvedValue({ considerLastLoginAsUsedBy: true })
const mockUpdateTenantPrefrencesApi = vi.fn().mockResolvedValue({ considerLastLoginAsUsedBy: true })
const mockAssetQRSupportDataApi = vi.fn().mockResolvedValue([])
const mockGetAssetKeywordsApi = vi.fn().mockResolvedValue({})

vi.mock('../../tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...a) => mockGetTenantPrefrencesApi(...a),
  updateTenantPrefrencesApi: (...a) => mockUpdateTenantPrefrencesApi(...a),
  assetQRSupportDataApi: (...a) => mockAssetQRSupportDataApi(...a),
  getAssetKeywordsApi: (...a) => mockGetAssetKeywordsApi(...a),
}))
vi.mock('../utils', () => ({
  getValidationRulesForReminderInterval: vi.fn(() => ({})),
}))
vi.mock('../../../category/category-api', () => ({
  getCategoryKeywordsApi: vi.fn().mockResolvedValue({}),
}))

import AssetPreferenceForm from '../asset-preferences-form.vue'

const ALL_FIELDS = [
  'acceptancePeriod',
  'assetBarcodePrefix',
  'assetConfirmationByUser',
  'assetMovementPrefix',
  'assetQrcodeSupport',
  'assetRelationshipAutoRefreshInterval',
  'assetTypeIds',
  'barcodeGenerationStrategy',
  'changeAssetTypeInAgentBasedDiscovery',
  'changeAssetTypeInAgentLessDiscovery',
  'changeCiStatusInAgentBasedDiscovery',
  'changeCiStatusInAgentLessDiscovery',
  'changeCiTypeInAgentBasedDiscovery',
  'changeCiTypeInAgentLessDiscovery',
  'changeStatusInAgentBasedDiscovery',
  'changeStatusInAgentLessDiscovery',
  'ciNameFormat',
  'ciTypeIds',
  'considerLastLoginAsUsedBy',
  'defaultSoftwareType',
  'enableVMDiscoveryOnHyperV',
  'excludeArchivedAssetCiOnDiscovery',
  'fetchAssetUsedDetailsDays',
  'fetchUsbPortDetails',
  'hardwareAssetNameFormat',
  'overWriteCiDisplayName',
  'reminderInterval',
  'sharedFolderDetails',
  'shouldFetchAssetUsedDetails',
  'shouldFetchSoftwares',
  'shouldOverrideAssetDisplayName',
  'softwareAssetNameFormat',
]

function mount(props = {}) {
  return shallowMount(AssetPreferenceForm, {
    props: {
      type: 'asset_preference',
      availableFields: ALL_FIELDS,
      ...props,
    },
  })
}

describe('AssetPreferenceForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getTenantPrefrencesApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetTenantPrefrencesApi).toHaveBeenCalled()
  })

  it('loading is false after data loaded', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.loading).toBe(false)
  })

  it('hasAssetModule reflects availableModules', () => {
    expect(mount().vm.hasAssetModule).toBe(true)
  })

  it('hasCmdbModule reflects availableModules', () => {
    expect(mount().vm.hasCmdbModule).toBe(true)
  })

  it('currentTab defaults to common', () => {
    expect(mount().vm.currentTab).toBe('common')
  })

  it('intervalOptions has 6 entries', () => {
    expect(mount().vm.intervalOptions).toHaveLength(6)
  })

  // Improvement 41675 — the three Unique Identifier settings moved to
  // Discovery And Agents > Unique Identifier Settings. This form must no longer
  // be a second source of truth for them, even if a caller still passes the keys.
  it('does not render the Unique Identifier rows even when their fields are requested', () => {
    const wrapper = mount({
      availableFields: [
        ...ALL_FIELDS,
        'assetUniqueIdentifierSshPropKeys',
        'assetUniqueIdentifierWmiPropKeys',
        'assetUniqueIdentifierSnmpPropKeys',
      ],
    })
    const html = wrapper.html()
    // Positive control — proves the template actually rendered, so the
    // not.toContain assertions below cannot pass vacuously.
    expect(html).toContain('consider_last_login_as_used_by')
    expect(html).not.toContain('asset_unique_identifier_ssh')
    expect(html).not.toContain('asset_unique_identifier_wmi')
    expect(html).not.toContain('asset_unique_identifier_snmp')
  })

  it('no longer exposes the Unique Identifier prop-key option lists', () => {
    const wrapper = mount()
    expect(wrapper.vm.assetUniqueIdentifierPropKeysOptions).toBeUndefined()
    expect(wrapper.vm.assetUniqueIdentifierPropKeysOptionsForSNMP).toBeUndefined()
  })

  it('barcodeGenerationStrategyOptions has 3 entries', () => {
    expect(mount().vm.barcodeGenerationStrategyOptions).toHaveLength(3)
  })

  it('handleSubmit calls updateTenantPrefrencesApi', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockUpdateTenantPrefrencesApi).toHaveBeenCalledWith(
      expect.any(Object),
      'asset_preference'
    )
  })

  it('handleQrCodeFieldChange adds key to qrCodeMandatoryPropKeys when checked', () => {
    const wrapper = mount()
    Object.assign(wrapper.vm.formData, { qrCodeMandatoryPropKeys: [], qrCodeCustomfieldKeys: [] })
    wrapper.vm.handleQrCodeFieldChange({ key: 'name', customField: false }, true)
    expect(wrapper.vm.formData.qrCodeMandatoryPropKeys).toContain('name')
  })

  it('handleQrCodeFieldChange removes key from qrCodeMandatoryPropKeys when unchecked', () => {
    const wrapper = mount()
    Object.assign(wrapper.vm.formData, {
      qrCodeMandatoryPropKeys: ['name'],
      qrCodeCustomfieldKeys: [],
    })
    wrapper.vm.handleQrCodeFieldChange({ key: 'name', customField: false }, false)
    expect(wrapper.vm.formData.qrCodeMandatoryPropKeys).not.toContain('name')
  })

  it('handleQrCodeFieldChange adds key to qrCodeCustomfieldKeys when customField=true and checked', () => {
    const wrapper = mount()
    Object.assign(wrapper.vm.formData, { qrCodeMandatoryPropKeys: [], qrCodeCustomfieldKeys: [] })
    wrapper.vm.handleQrCodeFieldChange({ key: 'cf_1', customField: true }, true)
    expect(wrapper.vm.formData.qrCodeCustomfieldKeys).toContain('cf_1')
  })

  it('resolveKeywords returns undefined for empty prefix', () => {
    const wrapper = mount()
    const result = wrapper.vm.resolveKeywords('')
    expect(result).toBeUndefined()
  })

  it('resolveKeywords returns string for non-empty prefix without keywords', () => {
    const wrapper = mount()
    const result = wrapper.vm.resolveKeywords('PREFIX')
    expect(typeof result).toBe('string')
  })

  it('hasAssetModule and hasCmdbModule reflect available modules', () => {
    const wrapper = mount()
    expect(wrapper.vm.hasAssetModule).toBe(true)
    expect(wrapper.vm.hasCmdbModule).toBe(true)
  })

  it('availableAssetType has hardware and non_it_asset', () => {
    const wrapper = mount()
    expect(wrapper.vm.availableAssetType).toEqual(['hardware', 'non_it_asset'])
  })

  it('reminderIntervalValidationRules computed returns object', () => {
    const wrapper = mount()
    expect(wrapper.vm.reminderIntervalValidationRules).toBeDefined()
  })

  it('acceptancePeriodValidationRules required and nonzero true', () => {
    const wrapper = mount()
    expect(wrapper.vm.acceptancePeriodValidationRules.required).toBe(true)
    expect(wrapper.vm.acceptancePeriodValidationRules.nonzero).toBe(true)
  })

  it('hardwareAssetPrefixComputed uppercases value', () => {
    const wrapper = mount()
    wrapper.vm.hardwareAssetPrefixComputed = 'abc'
    expect(wrapper.vm.formData.hardwareAssetPrefix).toBe('ABC')
    expect(wrapper.vm.hardwareAssetPrefixComputed).toBe('ABC')
  })

  it('softwareAssetPrefixComputed uppercases value', () => {
    const wrapper = mount()
    wrapper.vm.softwareAssetPrefixComputed = 'sft'
    expect(wrapper.vm.formData.softwareAssetPrefix).toBe('SFT')
  })

  it('nonItAssetPrefixComputed uppercases value', () => {
    const wrapper = mount()
    wrapper.vm.nonItAssetPrefixComputed = 'nit'
    expect(wrapper.vm.formData.nonItAssetPrefix).toBe('NIT')
  })

  it('consumableAssetPrefixComputed uppercases value', () => {
    const wrapper = mount()
    wrapper.vm.consumableAssetPrefixComputed = 'cns'
    expect(wrapper.vm.formData.consumableAssetPrefix).toBe('CNS')
  })

  it('assetMovementPrefixComputed sets value without forced upper', () => {
    const wrapper = mount()
    wrapper.vm.assetMovementPrefixComputed = 'amv'
    expect(wrapper.vm.formData.assetMovementPrefix).toBe('amv')
  })

  it('hardwareAssetNameFormatComputed assigns to formData', () => {
    const wrapper = mount()
    wrapper.vm.hardwareAssetNameFormatComputed = 'X'
    expect(wrapper.vm.formData.hardwareAssetNameFormat).toBe('X')
  })

  it('ciNameFormatComputed assigns to formData', () => {
    const wrapper = mount()
    wrapper.vm.ciNameFormatComputed = 'Y'
    expect(wrapper.vm.formData.ciNameFormat).toBe('Y')
  })

  it('softwareAssetNameFormatComputed assigns to formData', () => {
    const wrapper = mount()
    wrapper.vm.softwareAssetNameFormatComputed = 'Z'
    expect(wrapper.vm.formData.softwareAssetNameFormat).toBe('Z')
  })

  it('isCheckboxChecked returns true for mandatory key when present', () => {
    const wrapper = mount()
    Object.assign(wrapper.vm.formData, {
      qrCodeMandatoryPropKeys: ['name'],
      qrCodeCustomfieldKeys: [],
    })
    expect(wrapper.vm.isCheckboxChecked({ key: 'name', customField: false })).toBe(true)
  })

  it('isCheckboxChecked returns true for custom field when present', () => {
    const wrapper = mount()
    Object.assign(wrapper.vm.formData, {
      qrCodeMandatoryPropKeys: [],
      qrCodeCustomfieldKeys: ['cf_1'],
    })
    expect(wrapper.vm.isCheckboxChecked({ key: 'cf_1', customField: true })).toBe(true)
  })

  it('handleQrCodeFieldChange removes customfield when unchecked', () => {
    const wrapper = mount()
    Object.assign(wrapper.vm.formData, {
      qrCodeMandatoryPropKeys: [],
      qrCodeCustomfieldKeys: ['cf_1'],
    })
    wrapper.vm.handleQrCodeFieldChange({ key: 'cf_1', customField: true }, false)
    expect(wrapper.vm.formData.qrCodeCustomfieldKeys).not.toContain('cf_1')
  })

  it('handleKeyDown SPACE clicks button ref', () => {
    const wrapper = mount()
    const clickFn = vi.fn()
    wrapper.vm.hardwareAnchorLinkRef = { click: clickFn }
    const evt = new KeyboardEvent('keydown', { key: ' ' })
    wrapper.vm.handleKeyDown(evt, 'hardwareAnchorLinkRef')
    expect(clickFn).toHaveBeenCalled()
  })

  it('handleKeyDown non-keyboard event is no-op', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.handleKeyDown({}, 'hardwareAnchorLinkRef')).not.toThrow()
  })

  it('assetMovementPrefixValidation rules with prefixCount < 2 contains min_value', () => {
    const wrapper = mount()
    wrapper.vm.prefixCount = 1
    expect(wrapper.vm.assetMovementPrefixValidation.min_value).toBe(2)
  })

  it('assetMovementPrefixValidation rules with prefixCount > 24 contains max_value', () => {
    const wrapper = mount()
    wrapper.vm.prefixCount = 30
    expect(wrapper.vm.assetMovementPrefixValidation.max_value).toBe(24)
  })

  it('resolveKeywords resolves YYYY-YY keyword', () => {
    const wrapper = mount()
    const result = wrapper.vm.resolveKeywords('PRE{#YYYY-YY#}')
    expect(typeof result).toBe('string')
    expect(result).not.toContain('{#YYYY-YY#}')
  })

  it('assetMovementKeywordSelectorHide is safe with no element', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.assetMovementKeywordSelectorHide()).not.toThrow()
  })

  it('hardwareKeywordSelectorHide is safe with no element', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.hardwareKeywordSelectorHide()).not.toThrow()
  })

  it('ciKeywordSelectorHide is safe with no element', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.ciKeywordSelectorHide()).not.toThrow()
  })

  it('softwareKeywordSelectorHide is safe with no element', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.softwareKeywordSelectorHide()).not.toThrow()
  })

  it('insertKeywordForHardwareSupportedData is safe with no element', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.insertKeywordForHardwareSupportedData({ keyword: 'x' })).not.toThrow()
  })

  it('insertKeywordForCiSupportedData is safe with no element', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.insertKeywordForCiSupportedData({ keyword: 'x' })).not.toThrow()
  })

  it('insertKeywordForSoftwareSupportedData is safe with no element', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.insertKeywordForSoftwareSupportedData({ keyword: 'x' })).not.toThrow()
  })

  it('insertKeywordForAssetMovementPrefix is safe with no element', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.insertKeywordForAssetMovementPrefix({ keyword: 'x' })).not.toThrow()
  })

  it('insertKeywordForHardwareSupportedData mutates value when input exists', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const div = document.createElement('div')
    div.id = 'hardwarecontent'
    const input = document.createElement('input')
    input.value = 'ABC'
    div.appendChild(input)
    document.body.appendChild(div)
    wrapper.vm.insertKeywordForHardwareSupportedData({ keyword: 'KW' })
    expect(wrapper.vm.formData.hardwareAssetNameFormat).toContain('KW')
    document.body.removeChild(div)
  })

  it('insertKeywordForCiSupportedData mutates value when input exists', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const div = document.createElement('div')
    div.id = 'cicontent'
    const input = document.createElement('input')
    input.value = 'A'
    div.appendChild(input)
    document.body.appendChild(div)
    wrapper.vm.insertKeywordForCiSupportedData({ keyword: 'CIKW' })
    expect(wrapper.vm.formData.ciNameFormat).toContain('CIKW')
    document.body.removeChild(div)
  })

  it('insertKeywordForSoftwareSupportedData mutates value when input exists', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const div = document.createElement('div')
    div.id = 'softwarecontent'
    const input = document.createElement('input')
    input.value = ''
    div.appendChild(input)
    document.body.appendChild(div)
    wrapper.vm.insertKeywordForSoftwareSupportedData({ keyword: 'SKW' })
    expect(wrapper.vm.formData.softwareAssetNameFormat).toContain('SKW')
    document.body.removeChild(div)
  })

  it('insertKeywordForAssetMovementPrefix updates formData.assetMovementPrefix', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const div = document.createElement('div')
    div.id = 'asset-movement-prefix'
    const input = document.createElement('input')
    input.value = 'AM'
    div.appendChild(input)
    document.body.appendChild(div)
    wrapper.vm.insertKeywordForAssetMovementPrefix({ keyword: 'PK' })
    expect(wrapper.vm.formData.assetMovementPrefix).toContain('PK')
    document.body.removeChild(div)
  })
})

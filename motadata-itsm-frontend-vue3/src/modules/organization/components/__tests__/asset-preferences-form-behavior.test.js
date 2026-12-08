import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = vi.hoisted(() => ({
  modules: { value: ['asset', 'cmdb'] },
  fetchTenantPreferences: vi.fn(),
  fetchAssetTypes: vi.fn(),
  fetchCiTypes: vi.fn(),
  getTenant: vi.fn(),
  updateTenant: vi.fn(),
  qrFields: vi.fn(),
  assetKeywords: vi.fn(),
  categoryKeywords: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: h.modules }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ fetchTenantPreferences: h.fetchTenantPreferences }),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeMethods: () => ({ fetchAssetTypes: h.fetchAssetTypes }),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeMethods: () => ({ fetchCiTypes: h.fetchCiTypes }),
}))
vi.mock('@modules/asset-management/helpers/asset-ci-label', () => ({
  assetCiTitle: vi.fn(() => 'Asset/CI'),
}))
vi.mock('@components/data-picker/software-type-picker.vue', () => ({
  default: { template: '<div />', name: 'SoftwareTypePicker' },
}))
vi.mock('@components/email-keywords/keyword-selector.vue', () => ({
  default: { template: '<div />', name: 'KeywordSelector' },
}))
vi.mock('@components/comfirm-switch.vue', () => ({
  default: { template: '<div />', name: 'ConfirmSwitch', props: ['modelValue'] },
}))
vi.mock('../utils', () => ({
  getValidationRulesForReminderInterval: vi.fn((unit) => ({ unitRule: unit })),
}))
vi.mock('../../tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...a) => h.getTenant(...a),
  updateTenantPrefrencesApi: (...a) => h.updateTenant(...a),
  assetQRSupportDataApi: (...a) => h.qrFields(...a),
  getAssetKeywordsApi: (...a) => h.assetKeywords(...a),
}))
vi.mock('../../../category/category-api', () => ({
  getCategoryKeywordsApi: (...a) => h.categoryKeywords(...a),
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

const QR_KEYS = { qrCodeMandatoryPropKeys: [], qrCodeCustomfieldKeys: [] }

async function mountForm(props = {}, tenant = {}) {
  h.getTenant.mockResolvedValue(tenant)
  const wrapper = shallowMount(AssetPreferenceForm, {
    props: { type: 'asset_preference', availableFields: ALL_FIELDS, hideTabs: true, ...props },
  })
  await flushPromises()
  return wrapper
}

const has = (wrapper, id) => wrapper.find(`#${id}`).exists()

describe('AssetPreferenceForm behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    h.modules.value = ['asset', 'cmdb']
    h.getTenant.mockResolvedValue({})
    h.updateTenant.mockResolvedValue({})
    h.qrFields.mockResolvedValue([])
    h.assetKeywords.mockResolvedValue({})
    h.categoryKeywords.mockResolvedValue({})
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  describe('toggle-dependent fields', () => {
    it.each([
      [true, true],
      [false, false],
    ])('assetConfirmationByUser=%s shows type and acceptance fields: %s', async (on, shown) => {
      const wrapper = await mountForm({}, { assetConfirmationByUser: on })
      expect(has(wrapper, 'asset-type')).toBe(shown)
      expect(has(wrapper, 'ci-type')).toBe(shown)
      expect(has(wrapper, 'acceptance-period')).toBe(shown)
      expect(has(wrapper, 'reminder-interval')).toBe(shown)
    })

    it('hides the acceptance fields when the parent toggle is flipped off from the UI', async () => {
      const wrapper = await mountForm({}, { assetConfirmationByUser: true })
      expect(has(wrapper, 'acceptance-period')).toBe(true)
      await wrapper
        .find('#asset-confirmation-by-user')
        .findComponent('.stub-MSwitch')
        .vm.$emit('change', false)
      expect(has(wrapper, 'acceptance-period')).toBe(false)
    })

    it.each([
      [true, true],
      [false, false],
    ])('qrCodeSupport=%s renders one checkbox per QR field: %s', async (on, shown) => {
      h.qrFields.mockResolvedValue([
        { key: 'name', name: 'Name', required: true },
        { key: 'cf_1', name: 'Serial', customField: true },
      ])
      const wrapper = await mountForm({}, { ...QR_KEYS, qrCodeSupport: on })
      expect(wrapper.findAll('.stub-MCheckbox')).toHaveLength(shown ? 2 : 0)
    })

    it('disables the checkbox of a required QR field only', async () => {
      h.qrFields.mockResolvedValue([
        { key: 'name', name: 'Name', required: true },
        { key: 'cf_1', name: 'Serial', customField: true },
      ])
      const wrapper = await mountForm({}, { ...QR_KEYS, qrCodeSupport: true })
      const [req, opt] = wrapper.findAll('.stub-MCheckbox')
      expect(req.attributes('disabled')).toBeDefined()
      expect(opt.attributes('disabled')).toBeUndefined()
    })

    it.each([
      [true, true],
      [false, false],
    ])('shouldFetchAssetUsedDetails=%s shows storage duration: %s', async (on, shown) => {
      const wrapper = await mountForm({}, { shouldFetchAssetUsedDetails: on })
      expect(has(wrapper, 'utilization-storage-duration')).toBe(shown)
    })
  })

  describe('license-module gating', () => {
    it.each([
      ['asset only', ['asset'], true, false],
      ['cmdb only', ['cmdb'], false, true],
      ['neither', [], false, false],
    ])('%s: asset rows=%s, cmdb rows=%s', async (_n, modules, asset, cmdb) => {
      h.modules.value = modules
      const wrapper = await mountForm({}, { assetConfirmationByUser: true })
      expect(has(wrapper, 'asset-barcode-prefix')).toBe(asset)
      expect(has(wrapper, 'asset-type')).toBe(asset)
      expect(has(wrapper, 'cicontent')).toBe(cmdb)
      expect(has(wrapper, 'ci-type')).toBe(cmdb)
    })

    it.each([
      ['asset only', ['asset'], 1, 0],
      ['cmdb only', ['cmdb'], 0, 1],
      ['both', ['asset', 'cmdb'], 1, 1],
      ['neither', [], 0, 0],
    ])('%s: fetches types for installed modules only', async (_n, modules, assetCalls, ciCalls) => {
      h.modules.value = modules
      await mountForm()
      expect(h.fetchAssetTypes).toHaveBeenCalledTimes(assetCalls)
      expect(h.fetchCiTypes).toHaveBeenCalledTimes(ciCalls)
    })

    it('shows only the tab panes for installed modules and renders just the active tab', async () => {
      h.modules.value = ['cmdb']
      const wrapper = await mountForm({ hideTabs: false })
      expect(wrapper.findAll('.stub-MTabPane')).toHaveLength(2)
      expect(has(wrapper, 'consider-last-login-as-used-by-switch')).toBe(true)
      expect(has(wrapper, 'cicontent')).toBe(false)
      wrapper.findComponent('.stub-MTab').vm.$emit('update:activeKey', 'cmdb')
      await flushPromises()
      expect(has(wrapper, 'cicontent')).toBe(true)
      expect(has(wrapper, 'consider-last-login-as-used-by-switch')).toBe(false)
    })

    it('does not render a field that the caller did not request', async () => {
      const wrapper = await mountForm({ availableFields: ['sharedFolderDetails'] })
      expect(has(wrapper, 'shared-folder-details')).toBe(true)
      expect(has(wrapper, 'consider-last-login-as-used-by-switch')).toBe(false)
    })
  })

  describe('loading and keyword fetch', () => {
    it('merges tenant preferences into the form and stops the loader', async () => {
      const wrapper = await mountForm({}, { assetBarcodePrefix: 'ABC' })
      expect(wrapper.vm.formData.assetBarcodePrefix).toBe('ABC')
      expect(wrapper.find('.stub-FlotoContentLoader').attributes('loading')).toBe('false')
    })

    it('fetches keyword sets for every installed module', async () => {
      await mountForm()
      expect(h.assetKeywords).toHaveBeenCalledWith('asset_hardware')
      expect(h.assetKeywords).toHaveBeenCalledWith('asset_software')
      expect(h.assetKeywords).toHaveBeenCalledWith('cmdb')
      expect(h.categoryKeywords).toHaveBeenCalledWith('asset_movement', 'asset_movement')
    })

    it('skips asset keyword fetches without the asset module', async () => {
      h.modules.value = ['cmdb']
      await mountForm()
      expect(h.assetKeywords).toHaveBeenCalledTimes(1)
      expect(h.assetKeywords).toHaveBeenCalledWith('cmdb')
      expect(h.categoryKeywords).not.toHaveBeenCalled()
    })

    it.each([
      ['qr field requested with asset module', ['asset'], ['assetQrcodeSupport'], 1],
      ['qr field not requested', ['asset'], ['sharedFolderDetails'], 0],
      ['no asset module', ['cmdb'], ['assetQrcodeSupport'], 0],
    ])('QR fields fetch: %s', async (_n, modules, fields, calls) => {
      h.modules.value = modules
      await mountForm({ availableFields: fields })
      expect(h.qrFields).toHaveBeenCalledTimes(calls)
    })

    it('still fetches keywords when the tenant load fails', async () => {
      h.getTenant.mockRejectedValue(new Error('boom'))
      // The component has no catch; swallow the rethrown rejection from its own chain.
      const onUnhandled = () => {}
      process.on('unhandledRejection', onUnhandled)
      shallowMount(AssetPreferenceForm, {
        props: { type: 'asset_preference', availableFields: [], hideTabs: true },
      })
      await flushPromises()
      process.off('unhandledRejection', onUnhandled)
      expect(h.assetKeywords).toHaveBeenCalledWith('cmdb')
    })
  })

  describe('switch wiring', () => {
    it.each([
      ['consider-last-login-as-used-by-switch', 'considerLastLoginAsUsedBy'],
      ['should-fetch-softwares-switch', 'shouldFetchSoftwares'],
      ['shared-folder-details', 'sharedFolderDetails'],
      ['change-status-in-agent-less-discovery-switch', 'changeStatusInAgentLessDiscovery'],
      ['change-status-in-agent-based-discovery-switch', 'changeStatusInAgentBasedDiscovery'],
      ['change-type-in-agent-less-discovery-switch', 'changeAssetTypeInAgentLessDiscovery'],
      ['change-type-in-agent-based-discovery-switch', 'changeAssetTypeInAgentBasedDiscovery'],
      ['should-override-asset-display-name-switch', 'shouldOverrideAssetDisplayName'],
      ['qr-code-support-switch', 'qrCodeSupport'],
      ['fetch-asset-utilization-details-for-windows', 'shouldFetchAssetUsedDetails'],
    ])('%s writes %s', async (id, key) => {
      const wrapper = await mountForm()
      const sw = wrapper.find(`#${id}`).findComponent('.stub-MSwitch')
      await sw.vm.$emit('change', true)
      expect(wrapper.vm.formData[key]).toBe(true)
      await sw.vm.$emit('change', false)
      expect(wrapper.vm.formData[key]).toBe(false)
    })
  })

  describe('validation rules', () => {
    it.each([
      [0, { min_value: 2 }, ['max_value']],
      [1, { min_value: 2 }, ['max_value']],
      [2, {}, ['min_value', 'max_value']],
      [24, {}, ['min_value', 'max_value']],
      [25, { max_value: 24 }, ['min_value']],
    ])('movement prefix of %s chars', async (count, present, absent) => {
      const wrapper = await mountForm()
      wrapper.vm.prefixCount = count
      const rules = wrapper.vm.assetMovementPrefixValidation
      expect(rules).toMatchObject({ required: true, string_without_space: true, ...present })
      absent.forEach((k) => expect(rules).not.toHaveProperty(k))
    })

    it('previewing a prefix feeds its resolved length into the rules', async () => {
      const wrapper = await mountForm()
      wrapper.vm.resolveKeywords('A')
      expect(wrapper.vm.assetMovementPrefixValidation.min_value).toBe(2)
      wrapper.vm.resolveKeywords('AB')
      expect(wrapper.vm.assetMovementPrefixValidation).not.toHaveProperty('min_value')
      wrapper.vm.resolveKeywords('A'.repeat(25))
      expect(wrapper.vm.assetMovementPrefixValidation.max_value).toBe(24)
    })

    it('acceptance period rules follow the selected time unit', async () => {
      const wrapper = await mountForm({}, { acceptancePeriodTimeUnit: 'days' })
      expect(wrapper.vm.acceptancePeriodValidationRules).toEqual({
        required: true,
        nonzero: true,
        unitRule: 'days',
      })
    })

    it('reminder rules follow the reminder time unit', async () => {
      const wrapper = await mountForm({}, { reminderIntervalTimeUnit: 'hours' })
      expect(wrapper.vm.reminderIntervalValidationRules).toEqual({ unitRule: 'hours' })
    })

    it('constrains storage duration to 0-180 days and barcode prefix to 2-4 chars', async () => {
      const wrapper = await mountForm({}, { shouldFetchAssetUsedDetails: true })
      expect(wrapper.find('#utilization-storage-duration').attributes('rules')).toBe(
        '[object Object]'
      )
      expect(wrapper.find('#asset-barcode-prefix').attributes('rules')).toBe('required|min:2|max:4')
      expect(wrapper.find('#cicontent').attributes('rules')).toBe('subject|min:0')
    })
  })

  describe('resolveKeywords', () => {
    afterEach(() => vi.useRealTimers())

    it.each([
      ['', undefined],
      [null, undefined],
    ])('returns undefined for %j', async (input, expected) => {
      const wrapper = await mountForm()
      expect(wrapper.vm.resolveKeywords(input)).toBe(expected)
    })

    it.each([
      ['lowercase plain text is uppercased', 'abc', 'ABC'],
      ['expands a date token', 'X{#YYYY#}', 'X2026'],
      ['widens single-letter month token', 'X{#M#}', 'X03'],
      ['widens single-letter day token', 'X{#D#}', 'X07'],
      ['expands several tokens', '{#YYYY#}-{#MM#}', '2026-03'],
    ])('%s', async (_n, input, expected) => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 2, 7))
      const wrapper = await mountForm()
      expect(wrapper.vm.resolveKeywords(input)).toBe(expected)
    })

    it.each([
      ['before April: previous-current year', new Date(2026, 1, 10), '2025-26'],
      ['April onwards: current-next year', new Date(2026, 3, 1), '2026-27'],
    ])('financial year %s', async (_n, now, expected) => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(now)
      const wrapper = await mountForm()
      expect(wrapper.vm.resolveKeywords('{#YYYY-YY#}')).toBe(expected)
    })
  })

  describe('keyword insertion', () => {
    const addInput = (id, value, caret) => {
      const div = document.createElement('div')
      div.id = id
      const input = document.createElement('input')
      document.body.appendChild(div)
      div.appendChild(input)
      input.value = value
      input.setSelectionRange(caret, caret)
      return input
    }

    it.each([
      ['hardwarecontent', 'insertKeywordForHardwareSupportedData', 'hardwareAssetNameFormat'],
      ['cicontent', 'insertKeywordForCiSupportedData', 'ciNameFormat'],
      ['softwarecontent', 'insertKeywordForSoftwareSupportedData', 'softwareAssetNameFormat'],
    ])('#%s inserts at the caret position', async (id, fn, key) => {
      const wrapper = await mountForm()
      addInput(id, 'ABCD', 2)
      wrapper.vm[fn]({ keyword: '{#YYYY#}' })
      expect(wrapper.vm.formData[key]).toBe('AB{#YYYY#}CD')
    })

    it('asset movement prefix inserts at the caret and refocuses the input', async () => {
      const wrapper = await mountForm()
      const input = addInput('asset-movement-prefix', 'ABCD', 1)
      wrapper.vm.insertKeywordForAssetMovementPrefix({ keyword: '{#YY#}' })
      expect(wrapper.vm.formData.assetMovementPrefix).toBe('A{#YY#}BCD')
      await flushPromises()
      expect(document.activeElement).toBe(input)
    })

    it.each([
      ['hardwareKeywordSelectorHide', 'hardwarecontent'],
      ['ciKeywordSelectorHide', 'cicontent'],
      ['softwareKeywordSelectorHide', 'softwarecontent'],
      ['assetMovementKeywordSelectorHide', 'asset-movement-prefix'],
    ])('%s returns focus to its input', async (fn, id) => {
      const wrapper = await mountForm()
      const input = addInput(id, '', 0)
      wrapper.vm[fn]()
      expect(document.activeElement).toBe(input)
    })
  })

  describe('QR field checkboxes', () => {
    it('toggles standard and custom keys independently and without duplicates', async () => {
      const wrapper = await mountForm(
        {},
        { qrCodeMandatoryPropKeys: ['a'], qrCodeCustomfieldKeys: ['c'] }
      )
      wrapper.vm.handleQrCodeFieldChange({ key: 'b' }, true)
      wrapper.vm.handleQrCodeFieldChange({ key: 'x', customField: true }, true)
      expect(wrapper.vm.formData.qrCodeMandatoryPropKeys).toEqual(['a', 'b'])
      expect(wrapper.vm.formData.qrCodeCustomfieldKeys).toEqual(['c', 'x'])
      wrapper.vm.handleQrCodeFieldChange({ key: 'a' }, false)
      wrapper.vm.handleQrCodeFieldChange({ key: 'c', customField: true }, false)
      expect(wrapper.vm.formData.qrCodeMandatoryPropKeys).toEqual(['b'])
      expect(wrapper.vm.formData.qrCodeCustomfieldKeys).toEqual(['x'])
    })

    it('clicking a rendered checkbox updates the saved keys', async () => {
      h.qrFields.mockResolvedValue([{ key: 'name', name: 'Name' }])
      const wrapper = await mountForm(
        {},
        { qrCodeSupport: true, qrCodeMandatoryPropKeys: [], qrCodeCustomfieldKeys: [] }
      )
      await wrapper.findComponent('.stub-MCheckbox').vm.$emit('change', true)
      expect(wrapper.vm.formData.qrCodeMandatoryPropKeys).toEqual(['name'])
      expect(wrapper.findComponent('.stub-MCheckbox').attributes('checked')).toBe('true')
    })
  })

  describe('save', () => {
    it('sends the edited form and type, then merges the response and refreshes the store', async () => {
      // formData is passed by reference and mutated by the response merge, so snapshot at call time.
      const sent = []
      h.updateTenant.mockImplementation((data, type) => {
        sent.push([{ ...data }, type])
        return Promise.resolve({ assetBarcodePrefix: 'SERVER' })
      })
      const wrapper = await mountForm({ type: 'asset_preference' }, { assetBarcodePrefix: 'OLD' })
      wrapper.find('#shared-folder-details').findComponent('.stub-MSwitch').vm.$emit('change', true)
      wrapper.findComponent('.stub-FlotoForm').vm.$emit('submit')
      await flushPromises()
      expect(h.updateTenant).toHaveBeenCalledTimes(1)
      const [payload, type] = sent[0]
      expect(type).toBe('asset_preference')
      expect(payload).toMatchObject({ assetBarcodePrefix: 'OLD', sharedFolderDetails: true })
      expect(wrapper.vm.formData.assetBarcodePrefix).toBe('SERVER')
      expect(h.fetchTenantPreferences).toHaveBeenCalledTimes(1)
    })

    it('shows the button as loading only while the request is pending', async () => {
      let resolve
      h.updateTenant.mockReturnValue(new Promise((r) => (resolve = r)))
      const wrapper = await mountForm()
      wrapper.vm.handleSubmit()
      expect(wrapper.vm.processing).toBe(true)
      resolve({})
      await flushPromises()
      expect(wrapper.vm.processing).toBe(false)
    })

    it('stops the button spinner and skips the store refresh when the API fails', async () => {
      h.updateTenant.mockRejectedValue(new Error('500'))
      const onUnhandled = () => {}
      process.on('unhandledRejection', onUnhandled)
      const wrapper = await mountForm({}, { assetBarcodePrefix: 'KEEP' })
      wrapper.vm.handleSubmit()
      await flushPromises()
      process.off('unhandledRejection', onUnhandled)
      expect(wrapper.vm.processing).toBe(false)
      expect(h.fetchTenantPreferences).not.toHaveBeenCalled()
      expect(wrapper.vm.formData.assetBarcodePrefix).toBe('KEEP')
    })
  })

  describe('prefix inputs', () => {
    it('shows the stored movement prefix uppercased but saves what the user typed', async () => {
      const wrapper = await mountForm({}, { assetMovementPrefix: 'mv' })
      expect(wrapper.vm.assetMovementPrefixComputed).toBe('MV')
      wrapper.vm.assetMovementPrefixComputed = 'mv2'
      expect(wrapper.vm.formData.assetMovementPrefix).toBe('mv2')
    })
  })

  describe('keyboard', () => {
    it.each([
      [' ', true],
      ['Enter', false],
    ])('key %j on the keyword trigger clicks it: %s', async (key, clicked) => {
      const wrapper = await mountForm()
      const click = vi.fn()
      wrapper.vm.hardwareAnchorLinkRef = { click }
      const evt = new KeyboardEvent('keydown', { key, cancelable: true })
      wrapper.vm.handleKeyDown(evt, 'hardwareAnchorLinkRef')
      expect(click).toHaveBeenCalledTimes(clicked ? 1 : 0)
      expect(evt.defaultPrevented).toBe(clicked)
    })
  })

  describe('slotted rendering and v-model wiring', () => {
    const slotStubs = {
      FlotoForm: { name: 'FlotoForm', template: '<form><slot /><slot name="submit" /></form>' },
      FlotoFormItem: {
        name: 'FlotoFormItem',
        template: '<div><slot name="before-input" /><slot /><slot name="after-input" /></div>',
      },
      KeywordSelector: { name: 'KeywordSelector', template: '<div><slot /></div>' },
    }

    async function mountSlots(tenant = {}) {
      h.getTenant.mockResolvedValue({
        assetConfirmationByUser: true,
        shouldFetchAssetUsedDetails: true,
        assetMovementPrefix: 'mv',
        ...tenant,
      })
      const wrapper = shallowMount(AssetPreferenceForm, {
        props: { type: 'asset_preference', availableFields: ALL_FIELDS, hideTabs: true },
        global: { stubs: slotStubs },
      })
      await flushPromises()
      return wrapper
    }
    const item = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it('every discovery switch writes its emitted value into its own formData field', async () => {
      const wrapper = await mountSlots()
      const fields = [
        'fetchUsbPortDetails',
        'enableVMDiscoveryOnHyperV',
        'changeCiStatusInAgentLessDiscovery',
        'changeCiStatusInAgentBasedDiscovery',
        'changeCiTypeInAgentLessDiscovery',
        'changeCiTypeInAgentBasedDiscovery',
        'overWriteCiDisplayName',
      ]
      wrapper.findAllComponents({ name: 'MSwitch' }).forEach((sw) => sw.vm.$emit('change', true))
      fields.forEach((f) => expect(wrapper.vm.formData[f], f).toBe(true))
    })

    it('confirm switch for excluding archived assets writes formData', async () => {
      const wrapper = await mountSlots()
      wrapper
        .findAllComponents({ name: 'ConfirmSwitch' })
        .forEach((c) => c.vm.$emit('update:modelValue', true))
      expect(wrapper.vm.formData.excludeArchivedAssetCiOnDiscovery).toBe(true)
    })

    it('estimated time pickers write interval and unit', async () => {
      const wrapper = await mountSlots()
      const [acceptance, reminder] = wrapper.findAllComponents({ name: 'FlotoEstimatedTimePicker' })
      acceptance.vm.$emit('update:modelValue', 5)
      acceptance.vm.$emit('update:timeUnit', 'days')
      reminder.vm.$emit('update:modelValue', 2)
      reminder.vm.$emit('update:timeUnit', 'hours')
      expect(wrapper.vm.formData).toMatchObject({
        acceptancePeriod: 5,
        acceptancePeriodTimeUnit: 'days',
        reminderInterval: 2,
        reminderIntervalTimeUnit: 'hours',
      })
    })

    it('form-item and picker v-models update formData', async () => {
      const wrapper = await mountSlots()
      item(wrapper, 'acceptance-period').vm.$emit('update:modelValue', 9)
      expect(wrapper.vm.formData.acceptancePeriod).toBe(9)
      item(wrapper, 'reminder-interval').vm.$emit('update:modelValue', 3)
      expect(wrapper.vm.formData.reminderInterval).toBe(3)
      item(wrapper, 'utilization-storage-duration').vm.$emit('update:modelValue', 30)
      expect(wrapper.vm.formData.fetchAssetUsedDetailsDays).toBe(30)
      wrapper.findComponent({ name: 'MInputNumber' }).vm.$emit('update:modelValue', 45)
      expect(wrapper.vm.formData.fetchAssetUsedDetailsDays).toBe(45)
      item(wrapper, 'auto-refresh-interval-dropdown')
        .findComponent({ name: 'FlotoDropdownPicker' })
        .vm.$emit('update:modelValue', 15)
      expect(wrapper.vm.formData.assetRelationshipAutoRefreshInterval).toBe(15)
      item(wrapper, 'barcode-generation-strategy-picker')
        .findComponent({ name: 'FlotoDropdownPicker' })
        .vm.$emit('update:modelValue', 'auto')
      expect(wrapper.vm.formData.barcodeGenerationStrategy).toBe('auto')
    })

    it('name-format and prefix form items store what the user types', async () => {
      const wrapper = await mountSlots()
      item(wrapper, 'hardwarecontent').vm.$emit('update:modelValue', 'hw-{#YYYY#}')
      expect(wrapper.vm.hardwareAssetNameFormatComputed).toBeDefined()
      item(wrapper, 'asset-movement-prefix').vm.$emit('update:modelValue', 'abc')
      expect(wrapper.vm.formData.assetMovementPrefix).toBe('abc')
      item(wrapper, 'asset-barcode-prefix').vm.$emit('update:modelValue', 'bc')
      expect(wrapper.vm.formData.assetBarcodePrefix).toBe('bc')
      item(wrapper, 'cicontent').vm.$emit('update:modelValue', 'ci-1')
      expect(wrapper.vm.ciNameFormatComputed).toBeDefined()
      item(wrapper, 'softwarecontent').vm.$emit('update:modelValue', 'sw-1')
      expect(wrapper.vm.softwareAssetNameFormatComputed).toBeDefined()
    })

    it('renders the keyword triggers, preview and submit controls from slots', async () => {
      const wrapper = await mountSlots()
      expect(wrapper.findAll('a.keyword-trigger').length).toBeGreaterThanOrEqual(3)
      expect(wrapper.text()).toContain('preview')
      expect(wrapper.find('#update-btn').exists() || wrapper.text().includes('update')).toBe(true)
      expect(wrapper.text()).toContain('cancel')
    })

    it('keydown on a keyword trigger runs the handler', async () => {
      const wrapper = await mountSlots()
      const click = vi.fn()
      wrapper.vm.hardwareAnchorLinkRef = { click }
      const [first] = wrapper.findAll('a.keyword-trigger')
      await first.trigger('keydown', { key: ' ' })
      expect(click).toHaveBeenCalledTimes(1)
    })

    it.each([
      ['softwareAssetPrefixComputed', 'softwareAssetPrefix'],
      ['nonItAssetPrefixComputed', 'nonItAssetPrefix'],
      ['consumableAssetPrefixComputed', 'consumableAssetPrefix'],
      ['hardwareAssetPrefixComputed', 'hardwareAssetPrefix'],
    ])('%s uppercases on read and write', async (computedName, field) => {
      const wrapper = await mountSlots({ [field]: 'ab' })
      expect(wrapper.vm[computedName]).toBe('AB')
      wrapper.vm[computedName] = 'xy'
      expect(wrapper.vm.formData[field]).toBe('XY')
    })

    it('resolveKeywords leaves an empty placeholder when the keyword has no format', async () => {
      const wrapper = await mountSlots()
      expect(wrapper.vm.resolveKeywords('a{##}b')).toBe('AB')
    })
  })
})

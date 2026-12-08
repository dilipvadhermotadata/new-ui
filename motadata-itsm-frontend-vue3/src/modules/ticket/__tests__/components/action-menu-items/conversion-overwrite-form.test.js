import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
    CMDB: 'cmdb',
  },
}))

const {
  mockGetServiceCatalogApi,
  mockAvailableModules,
  mockErrorNotification,
  mockRequestFormFields,
} = vi.hoisted(() => ({
  mockGetServiceCatalogApi: vi.fn().mockResolvedValue({}),
  mockAvailableModules: { value: ['asset', 'cmdb'] },
  mockErrorNotification: vi.fn(),
  mockRequestFormFields: { value: [{ inputType: 'text' }, { inputType: 'status' }] },
}))
vi.mock('@ui', () => ({ errorNotification: (...a) => mockErrorNotification(...a) }))
vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: {
    name: 'FormRulesProvider',
    props: ['moduleName', 'parentResourceId', 'customFields'],
    template: '<div class="stub-FormRulesProvider"><slot /></div>',
  },
}))
vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({ availableModules: mockAvailableModules }),
}))
vi.mock('@/modules/service-catalog/service-catalog-api', () => ({
  getServiceCatalogApi: (...args) => mockGetServiceCatalogApi(...args),
}))
vi.mock('@/modules/ticket/components/link-asset-drawer.vue', () => ({
  default: {
    name: 'LinkAssetDrawer',
    props: ['moduleName', 'defaultSelectedAssets', 'serviceCatalogId'],
    emits: ['change'],
    template: '<button class="stub-link-asset">link {{ moduleName }}</button>',
  },
}))

const mockGetFormApi = vi.fn().mockResolvedValue({ fields: [{ inputType: 'text', id: 1 }] })
vi.mock('@/modules/form/form-api', () => ({
  getFormApi: (...args) => mockGetFormApi(...args),
}))

const mockGetFieldMappingApi = vi.fn().mockResolvedValue({ mapping: [] })
vi.mock('@/state/field-mapping/api', () => ({
  getFieldMappingApi: (...args) => mockGetFieldMappingApi(...args),
}))

vi.mock('@/state/form', () => ({
  useFormComputed: () => ({
    requestForm: {
      get value() {
        return { fields: mockRequestFormFields.value }
      },
    },
  }),
}))

const mockHandleRequesterSelected = vi.fn()
vi.mock('@/components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    template: '<div class="stub-FormConsumer"><slot name="submit" /><slot name="reset" /></div>',
    props: {
      modelValue: {},
      withSubmit: {},
      avoidDefaultValue: {},
      formFields: {},
      externalData: {},
      moduleName: {},
      applyFormRules: { type: Boolean, default: false },
      allowFieldMapping: { type: Boolean, default: false },
      serviceCatalogFieldMapping: {},
      serviceCatalogId: {},
    },
    emits: ['requesterSelected', 'requesterIdSelected'],
    setup() {
      return { handleRequesterSelected: mockHandleRequesterSelected }
    },
  },
}))

import ConversionOverwriteForm from '../../../components/action-menu-items/conversion/conversion-overwrite-form.vue'

describe('ConversionOverwriteForm', () => {
  const defaultProps = {
    value: {},
    conversionType: 'inc_to_sr',
    serviceCatalogId: undefined,
    overwriteExistingData: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockRequestFormFields.value = [{ inputType: 'text' }, { inputType: 'status' }]
  })

  const mountComponent = (props = {}) => {
    return shallowMount(ConversionOverwriteForm, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: {
          FormConsumer: false,
          FormRulesProvider: false,
        },
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('computes moduleName as service_catalog for inc_to_sr', () => {
    const wrapper = mountComponent({ conversionType: 'inc_to_sr' })
    expect(wrapper.vm.moduleName).toBe('service_catalog')
  })

  it('computes moduleName as request for sr_to_inc', () => {
    const wrapper = mountComponent({ conversionType: 'sr_to_inc' })
    expect(wrapper.vm.moduleName).toBe('request')
  })

  it('calls getFormApi when serviceCatalogId is provided', () => {
    mountComponent({ serviceCatalogId: 42 })
    expect(mockGetFormApi).toHaveBeenCalledWith('service_catalog', 42, undefined, false)
  })

  it('does not call getFormApi when serviceCatalogId is undefined', () => {
    mountComponent({ serviceCatalogId: undefined })
    expect(mockGetFormApi).not.toHaveBeenCalled()
  })

  it('filters out status fields from incidentFormFields for inc_to_sr', () => {
    const wrapper = mountComponent({ conversionType: 'inc_to_sr' })
    // Status field should be filtered out
    const hasStatusField = wrapper.vm.incidentFormFields.some((f) => f.inputType === 'status')
    expect(hasStatusField).toBe(false)
  })

  it('deduplicates SC system fields from incidentFormFields for inc_to_sr', async () => {
    // SC form returns a system field with paramName 'description'
    mockGetFormApi.mockResolvedValue({
      fields: [{ isSystemField: true, paramName: 'description', inputType: 'text', id: 10 }],
    })
    // requestForm has a matching system field plus a non-system field
    mockRequestFormFields.value = [
      { isSystemField: true, paramName: 'description', inputType: 'text', id: 10 },
      { isSystemField: false, paramName: 'priority', inputType: 'dropdown', id: 11 },
      { inputType: 'status', id: 12 },
    ]
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    const paramNames = wrapper.vm.incidentFormFields.map((f) => f.paramName)
    // description is a SC system field — must be excluded from incident section
    expect(paramNames).not.toContain('description')
    // priority is not a system field — must remain
    expect(paramNames).toContain('priority')
  })

  it('re-filters incidentFormFields after serviceCatalogFormFields loads asynchronously', async () => {
    mockRequestFormFields.value = [
      { isSystemField: true, paramName: 'name', inputType: 'text', id: 20 },
      { isSystemField: false, paramName: 'priority', inputType: 'dropdown', id: 21 },
    ]
    // First fetch returns empty SC fields
    mockGetFormApi.mockResolvedValueOnce({ fields: [] })
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    // Without SC system fields, 'name' field is still included
    expect(wrapper.vm.incidentFormFields.some((f) => f.paramName === 'name')).toBe(true)

    // Second fetch returns a SC system field with paramName 'name'
    mockGetFormApi.mockResolvedValueOnce({
      fields: [{ isSystemField: true, paramName: 'name', inputType: 'text', id: 20 }],
    })
    await wrapper.setProps({ serviceCatalogId: 43 })
    await flushPromises()
    // After SC fields arrive, watcher re-runs getFormFields and deduplicates
    expect(wrapper.vm.serviceCatalogFormFields.some((f) => f.paramName === 'name')).toBe(true)
    expect(wrapper.vm.incidentFormFields.some((f) => f.paramName === 'name')).toBe(false)
  })

  it('shows incident fields section when overwriteExistingData is true', () => {
    const wrapper = mountComponent({ overwriteExistingData: true })
    expect(wrapper.html()).toContain('incident')
  })

  it('shows incident fields section for sr_to_inc even when overwriteExistingData is false', () => {
    const wrapper = mountComponent({ conversionType: 'sr_to_inc', overwriteExistingData: false })
    expect(wrapper.html()).toContain('incident')
  })

  it('applies form rules to the incident fields section (Form Rules during conversion)', () => {
    const wrapper = mountComponent({ conversionType: 'sr_to_inc', overwriteExistingData: false })
    const incidentFormConsumer = wrapper
      .findAllComponents({ name: 'FormConsumer' })
      .find((c) => c.props('moduleName') === 'request')
    expect(incidentFormConsumer.props('applyFormRules')).toBe(true)
  })

  it('enables user field mapping on the incident fields section (sr_to_inc)', () => {
    const wrapper = mountComponent({ conversionType: 'sr_to_inc', overwriteExistingData: false })
    const incidentFormConsumer = wrapper
      .findAllComponents({ name: 'FormConsumer' })
      .find((c) => c.props('moduleName') === 'request')
    expect(incidentFormConsumer.props('allowFieldMapping')).toBe(true)
  })

  it('fetches the service catalog field mapping when serviceCatalogId is provided', async () => {
    mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    expect(mockGetFieldMappingApi).toHaveBeenCalledWith('service_catalog', {
      destinationFormId: undefined,
    })
  })

  it('enables user field mapping on the service catalog fields section and passes the fetched mapping', async () => {
    mockGetFieldMappingApi.mockResolvedValueOnce({ mapping: [{ from: 'a', to: 'b' }] })
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    const scFormConsumer = wrapper
      .findAllComponents({ name: 'FormConsumer' })
      .find((c) => c.props('moduleName') === 'service_catalog')
    expect(scFormConsumer.props('allowFieldMapping')).toBe(true)
    expect(scFormConsumer.props('serviceCatalogFieldMapping')).toEqual({
      mapping: [{ from: 'a', to: 'b' }],
    })
  })

  it('discards a stale getForm response when serviceCatalogId changes before it resolves', async () => {
    // Service A's getFormApi call is slow and only resolves AFTER service B's
    // entire getForm() (both awaits) has already settled — the final state must
    // reflect B (the latest selection), not A (the stale one).
    let resolveA
    mockGetFormApi.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveA = () => resolve({ id: 'form-a', fields: [{ inputType: 'text', id: 1 }] })
        })
    )

    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 41 })

    mockGetFormApi.mockResolvedValueOnce({ id: 'form-b', fields: [{ inputType: 'text', id: 2 }] })
    mockGetFieldMappingApi.mockResolvedValueOnce({ mapping: [{ from: 'fresh-b' }] })
    await wrapper.setProps({ serviceCatalogId: 42 })
    await flushPromises()
    expect(wrapper.vm.serviceCatalogFieldMapping).toEqual({ mapping: [{ from: 'fresh-b' }] })

    // Now let service A's slow fetch resolve, after B has already settled — its
    // stale response (and stale field mapping fetch) must be discarded.
    resolveA()
    await flushPromises()

    expect(wrapper.vm.serviceCatalogFieldMapping).toEqual({ mapping: [{ from: 'fresh-b' }] })
  })

  it('prefills the source ticket requester onto formValue once the SC mapping loads (inc_to_sr)', async () => {
    // Without this, formValue never carries requesterId when overwriteExistingData
    // is unchecked (conversion.vue resets requestRest to {} on drawer open), so
    // FormConsumer's setReqeusterDetails() never resolves a requester and field
    // mapping never has anything to apply — mirrors change-service-split-view's
    // prefillCommonFields() requester carry-over.
    const wrapper = mountComponent({
      conversionType: 'inc_to_sr',
      serviceCatalogId: 42,
      resource: { requesterId: 7, requester: 'Jane' },
    })
    await flushPromises()
    const emitted = wrapper.emitted('update:value')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0]).toMatchObject({ requesterId: 7, requester: 'Jane' })
  })

  it('does not re-prefill the requester if formValue already carries it', async () => {
    const wrapper = mountComponent({
      conversionType: 'inc_to_sr',
      serviceCatalogId: 42,
      value: { requesterId: 7 },
      resource: { requesterId: 7, requester: 'Jane' },
    })
    await flushPromises()
    expect(wrapper.emitted('update:value')).toBeFalsy()
  })

  it('fetches request-module field mapping and prefills the requester for sr_to_inc', async () => {
    const wrapper = mountComponent({
      conversionType: 'sr_to_inc',
      overwriteExistingData: false,
      resource: { requesterId: 9, requester: 'Bob' },
    })
    await flushPromises()
    const emitted = wrapper.emitted('update:value')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0]).toMatchObject({ requesterId: 9, requester: 'Bob' })
  })

  it('re-applies field mapping via handleRequesterSelected when the SC FormConsumer resolves a requester', async () => {
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    const scFormConsumer = wrapper
      .findAllComponents({ name: 'FormConsumer' })
      .find((c) => c.props('moduleName') === 'service_catalog')
    expect(scFormConsumer).toBeTruthy()
    // FormConsumer's own setReqeusterDetails() resolves the requester and emits
    // requesterSelected — the parent's onRequesterSelected must forward it back
    // into handleRequesterSelected so handleApplyFieldMapping runs (guarded to
    // fire only once per requester resolution).
    scFormConsumer.vm.$emit('requesterSelected', { id: 7, name: 'Jane' })
    await nextTick()
    expect(mockHandleRequesterSelected).toHaveBeenCalledWith({ id: 7, name: 'Jane' })
  })

  it('does not re-apply field mapping twice for the same requester resolution', async () => {
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    const scFormConsumer = wrapper
      .findAllComponents({ name: 'FormConsumer' })
      .find((c) => c.props('moduleName') === 'service_catalog')
    scFormConsumer.vm.$emit('requesterSelected', { id: 7, name: 'Jane' })
    await nextTick()
    scFormConsumer.vm.$emit('requesterSelected', { id: 7, name: 'Jane' })
    await nextTick()
    expect(mockHandleRequesterSelected).toHaveBeenCalledTimes(1)
  })

  it('wraps the incident fields FormConsumer in a FormRulesProvider for the request module', () => {
    const wrapper = mountComponent({ conversionType: 'sr_to_inc', overwriteExistingData: false })
    const providers = wrapper.findAllComponents({ name: 'FormRulesProvider' })
    expect(providers.some((p) => p.props('moduleName') === 'request')).toBe(true)
  })

  it('computes moduleName as service_catalog for sr_to_sr', () => {
    const wrapper = mountComponent({ conversionType: 'sr_to_sr' })
    expect(wrapper.vm.moduleName).toBe('service_catalog')
  })

  it('hides incident fields section for sr_to_sr even when overwriteExistingData is true', () => {
    const wrapper = mountComponent({ conversionType: 'sr_to_sr', overwriteExistingData: true })
    expect(wrapper.html()).not.toContain('incident')
  })

  it('calls getFormApi for sr_to_sr when serviceCatalogId is provided', () => {
    mountComponent({ conversionType: 'sr_to_sr', serviceCatalogId: 99 })
    expect(mockGetFormApi).toHaveBeenCalledWith('service_catalog', 99, undefined, false)
  })

  it('emits update:value when formValue changes', async () => {
    const wrapper = mountComponent()
    wrapper.vm.formValue = { test: 'value' }
    await nextTick()
    expect(wrapper.emitted('update:value')).toBeTruthy()
  })

  // --- Link Asset / Link CI gating against the TARGET SR config (bug fix, inc_to_sr) ---

  it('shows Link buttons for inc_to_sr when the target SR enables the toggles', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({
      allowRequesterToLinkMyAsset: true,
      allowRequesterToLinkMyCi: true,
    })
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    expect(mockGetServiceCatalogApi).toHaveBeenCalledWith(42)
    expect(wrapper.vm.showAssetLinkButton).toBe(true)
    expect(wrapper.vm.showCiLinkButton).toBe(true)
    expect(wrapper.findAllComponents({ name: 'LinkAssetDrawer' }).length).toBe(2)
  })

  it('hides Link buttons when the target SR disables the toggles', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({
      allowRequesterToLinkMyAsset: false,
      allowRequesterToLinkMyCi: false,
    })
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    expect(wrapper.findAllComponents({ name: 'LinkAssetDrawer' }).length).toBe(0)
  })

  it('keeps Link buttons hidden for sr_to_inc (no target service request)', async () => {
    const wrapper = mountComponent({ conversionType: 'sr_to_inc', serviceCatalogId: undefined })
    await flushPromises()
    expect(mockGetServiceCatalogApi).not.toHaveBeenCalled()
    expect(wrapper.vm.showAssetLinkButton).toBe(false)
    expect(wrapper.findAllComponents({ name: 'LinkAssetDrawer' }).length).toBe(0)
  })

  // --- Mandatory Link Asset / Link CI validation before conversion save (bug fix, inc_to_sr) ---

  it('validateLinkAssetCi returns false and notifies when target SR marks Link Asset mandatory and none selected', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({ allowRequesterToLinkMyAsset: true })
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    wrapper.vm.scFormRef = { fieldRulesState: { linkAssetIds: { mandatory: true } } }
    expect(wrapper.vm.validateLinkAssetCi()).toBe(false)
    expect(mockErrorNotification).toHaveBeenCalledTimes(1)
  })

  it('validateLinkAssetCi returns true when the mandatory Link Asset has a selection', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({ allowRequesterToLinkMyAsset: true })
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    wrapper.vm.scFormRef = { fieldRulesState: { linkAssetIds: { mandatory: true } } }
    wrapper.vm.selectedAssets = [{ id: 5, model: 'asset_hardware' }]
    expect(wrapper.vm.validateLinkAssetCi()).toBe(true)
    expect(mockErrorNotification).not.toHaveBeenCalled()
  })

  it('validateLinkAssetCi returns false when target SR marks Link CI mandatory and none selected', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({ allowRequesterToLinkMyCi: true })
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    wrapper.vm.scFormRef = { fieldRulesState: { linkCiIds: { mandatory: true } } }
    expect(wrapper.vm.validateLinkAssetCi()).toBe(false)
    expect(mockErrorNotification).toHaveBeenCalledTimes(1)
  })

  it('validateLinkAssetCi returns true when Link Asset / Link CI are not mandatory', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({
      allowRequesterToLinkMyAsset: true,
      allowRequesterToLinkMyCi: true,
    })
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    wrapper.vm.scFormRef = { fieldRulesState: {} }
    expect(wrapper.vm.validateLinkAssetCi()).toBe(true)
    expect(mockErrorNotification).not.toHaveBeenCalled()
  })

  it('validateLinkAssetCi returns true when Link Asset / Link CI are mandatory but hidden by a form rule', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({
      allowRequesterToLinkMyAsset: true,
      allowRequesterToLinkMyCi: true,
    })
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    wrapper.vm.scFormRef = {
      fieldRulesState: {
        linkAssetIds: { mandatory: true, hide: true },
        linkCiIds: { mandatory: true, hide: true },
      },
    }
    expect(wrapper.vm.validateLinkAssetCi()).toBe(true)
    expect(mockErrorNotification).not.toHaveBeenCalled()
  })

  // --- Form-rule hide / disable parity on Link Asset / Link CI (bug fix, inc_to_sr) ---

  it('derives Link Asset / Link CI hide+disable from the target service fieldRulesState', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({ allowRequesterToLinkMyAsset: true })
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    wrapper.vm.scFormRef = {
      fieldRulesState: { linkAssetIds: { hide: true }, linkCiIds: { disable: true } },
    }
    expect(wrapper.vm.linkAssetRules).toEqual({ hide: true })
    expect(wrapper.vm.linkCiRules).toEqual({ disable: true })
  })

  it('defaults Link Asset / Link CI rule state to empty when no rules are present', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({ allowRequesterToLinkMyAsset: true })
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    wrapper.vm.scFormRef = { fieldRulesState: {} }
    expect(wrapper.vm.linkAssetRules).toEqual({})
    expect(wrapper.vm.linkCiRules).toEqual({})
  })

  // --- buildTemplateDefaults (Bug 45955: restore template defaults on uncheck) ---

  it('buildTemplateDefaults collects defaultValue from serviceCatalogFormFields for inc_to_sr', async () => {
    mockGetFormApi.mockResolvedValue({
      fields: [
        { id: 1, inputType: 'text', defaultValue: 'SR Default Subject' },
        {
          id: 2,
          inputType: 'text',
          isSystemField: true,
          paramName: 'priority',
          defaultValue: 'low',
        },
        { id: 3, inputType: 'text' },
      ],
    })
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    expect(wrapper.vm.buildTemplateDefaults()).toEqual({ 1: 'SR Default Subject', priority: 'low' })
  })

  it('buildTemplateDefaults collects defaultValue from incidentFormFields for sr_to_inc', async () => {
    mockRequestFormFields.value = [
      { id: 5, inputType: 'text', defaultValue: 'Incident Default Subject' },
      { id: 6, inputType: 'text' },
    ]
    const wrapper = mountComponent({ conversionType: 'sr_to_inc' })
    await flushPromises()
    expect(wrapper.vm.buildTemplateDefaults()).toEqual({ 5: 'Incident Default Subject' })
  })

  it('buildTemplateDefaults returns an empty object when the target has no fields with defaults', async () => {
    mockGetFormApi.mockResolvedValue({ fields: [{ id: 1, inputType: 'text' }] })
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', serviceCatalogId: 42 })
    await flushPromises()
    expect(wrapper.vm.buildTemplateDefaults()).toEqual({})
  })

  // --- FormConsumer remount on toggle (Bug 45955: FormConsumer's internal formData
  // only merges incoming v-model changes, so a plain prop update can't clear a stale
  // field that has no configured template default — only a full remount can) ---

  it('remounts the SC FormConsumer when overwriteExistingData toggles, so stale merged state is cleared', async () => {
    mockGetFormApi.mockResolvedValue({ fields: [{ id: 1, inputType: 'text' }] })
    const wrapper = mountComponent({
      conversionType: 'inc_to_sr',
      serviceCatalogId: 42,
      overwriteExistingData: false,
    })
    await flushPromises()
    const elBefore = wrapper.findComponent({ name: 'FormConsumer' }).element

    await wrapper.setProps({ overwriteExistingData: true })
    await flushPromises()
    const elAfter = wrapper.findComponent({ name: 'FormConsumer' }).element

    expect(elAfter).not.toBe(elBefore)
  })

  it('remounts the incident FormConsumer for sr_to_inc when overwriteExistingData toggles', async () => {
    const wrapper = mountComponent({
      conversionType: 'sr_to_inc',
      overwriteExistingData: false,
    })
    await flushPromises()
    const formConsumers = wrapper.findAllComponents({ name: 'FormConsumer' })
    const elBefore = formConsumers[formConsumers.length - 1].element

    await wrapper.setProps({ overwriteExistingData: true })
    await flushPromises()
    const formConsumersAfter = wrapper.findAllComponents({ name: 'FormConsumer' })
    const elAfter = formConsumersAfter[formConsumersAfter.length - 1].element

    expect(elAfter).not.toBe(elBefore)
  })
})

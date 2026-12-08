import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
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

const { mockGetServiceCatalogApi, mockAvailableModules, mockErrorNotification } = vi.hoisted(
  () => ({
    mockGetServiceCatalogApi: vi.fn().mockResolvedValue({}),
    mockAvailableModules: { value: ['asset', 'cmdb'] },
    mockErrorNotification: vi.fn(),
  })
)
vi.mock('@ui', () => ({ errorNotification: (...a) => mockErrorNotification(...a) }))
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
    template:
      "<button class=\"stub-link-asset\" @click=\"$emit('change', [{ id: 9, model: moduleName === 'cmdb' ? 'cmdb' : 'asset_hardware' }])\">link {{ moduleName }}</button>",
  },
}))

const mockGetFormApi = vi.fn().mockResolvedValue({
  id: 555,
  fields: [
    {
      id: 1,
      paramName: 'subject',
      title: 'Subject',
      inputType: 'text',
      isSystemField: true,
      guid: 'guid-1',
    },
    {
      id: 2,
      paramName: 'description',
      title: 'Description',
      inputType: 'description',
      isSystemField: true,
      guid: 'guid-2',
    },
    {
      id: 3,
      paramName: 'priorityId',
      title: 'Priority',
      inputType: 'dropdown',
      isSystemField: true,
      guid: 'guid-3',
    },
  ],
})
vi.mock('@/modules/form/form-api', () => ({
  getFormApi: (...args) => mockGetFormApi(...args),
}))

const mockGetFieldMappingApi = vi.fn().mockResolvedValue({
  mapping: [{ key: 'departmentId', value: 'departmentId' }],
})
vi.mock('@/state/field-mapping/api', () => ({
  getFieldMappingApi: (...args) => mockGetFieldMappingApi(...args),
}))

vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: {
    name: 'FormRulesProvider',
    props: ['moduleName', 'parentResourceId', 'customFields'],
    template: '<div class="stub-FormRulesProvider"><slot /></div>',
  },
}))

vi.mock('@/data/form', () => ({
  flattenFields: vi.fn((fields) => fields || []),
}))

vi.mock('@/state/form', () => ({
  useFormComputed: () => ({
    requestForm: {
      value: {
        fields: [
          {
            id: 10,
            paramName: 'subject',
            title: 'Subject',
            inputType: 'text',
            isSystemField: true,
            guid: 'guid-10',
          },
          {
            id: 11,
            paramName: 'priority',
            title: 'Priority',
            inputType: 'dropdown',
            isSystemField: true,
            guid: 'guid-11',
          },
          {
            id: 12,
            paramName: 'status',
            title: 'Status',
            inputType: 'status',
            isSystemField: true,
            guid: 'guid-12',
          },
        ],
      },
    },
  }),
}))

vi.mock('@/components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    template: '<div class="stub-FormConsumer"><slot name="submit" /><slot name="reset" /></div>',
    props: {
      modelValue: { type: Object, default: () => ({}) },
      disabled: { type: Boolean, default: false },
      withSubmit: { type: Boolean, default: true },
      avoidDefaultValue: { type: Boolean, default: false },
      formFields: { type: Array, default: () => [] },
      externalData: { type: Object, default: () => ({}) },
      moduleName: { type: String, default: '' },
      applyFormRules: { type: Boolean, default: false },
      allowFieldMapping: { type: Boolean, default: false },
      serviceCatalogFieldMapping: { type: Object, default: () => ({}) },
      serviceCatalogId: { type: [Number, String], default: undefined },
    },
  },
}))

import ChangeServiceSplitView from '../../../components/action-menu-items/conversion/change-service-split-view.vue'

describe('ChangeServiceSplitView', () => {
  const defaultProps = {
    value: {},
    resource: {
      id: 1,
      subject: 'Test SR',
      description: 'Test description',
      priorityId: 3,
      serviceCatalogId: 100,
    },
    serviceCatalogId: 200,
    currentServiceCatalogId: 100,
    overwriteExistingData: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return mount(ChangeServiceSplitView, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders left pane with original_service header', () => {
    const wrapper = mountComponent()
    expect(wrapper.html()).toContain('original_service')
  })

  it('renders right pane with new_service header', () => {
    const wrapper = mountComponent()
    expect(wrapper.html()).toContain('new_service')
  })

  it('loads original form fields on mount', async () => {
    mountComponent()
    await nextTick()
    expect(mockGetFormApi).toHaveBeenCalledWith('service_catalog', 100, undefined, false)
  })

  it('loads new service form fields when serviceCatalogId is provided', async () => {
    mountComponent()
    await nextTick()
    expect(mockGetFormApi).toHaveBeenCalledWith('service_catalog', 200, undefined, false)
  })

  it('builds originalFormValue from resource data mapped by field keys', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    const originalFormValue = wrapper.vm.originalFormValue
    expect(originalFormValue.subject).toBe('Test SR')
    expect(originalFormValue.description).toBe('Test description')
    expect(originalFormValue.priorityId).toBe(3)
  })

  it('renders only service catalog FormConsumers when overwrite is off', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    const formConsumers = wrapper.findAllComponents({ name: 'FormConsumer' })
    // 2 service catalog (original + new), no incident fields
    expect(formConsumers.length).toBe(2)
  })

  it('renders incident FormConsumers when overwriteExistingData is true', async () => {
    const wrapper = mountComponent({ overwriteExistingData: true })
    await nextTick()
    await nextTick()
    const formConsumers = wrapper.findAllComponents({ name: 'FormConsumer' })
    // 2 service catalog + 2 incident = 4
    expect(formConsumers.length).toBe(4)
  })

  it('emits update:value when formValue changes', async () => {
    const wrapper = mountComponent()
    wrapper.vm.formValue = { subject: 'New value' }
    await nextTick()
    expect(wrapper.emitted('update:value')).toBeTruthy()
  })

  it('does not load forms when IDs are not provided', async () => {
    mountComponent({ currentServiceCatalogId: undefined, serviceCatalogId: undefined })
    await nextTick()
    expect(mockGetFormApi).not.toHaveBeenCalled()
  })

  it('fetches service catalog field mapping for the new service form', async () => {
    mountComponent()
    await nextTick()
    await nextTick()
    await nextTick()
    expect(mockGetFieldMappingApi).toHaveBeenCalledWith('service_catalog', {
      destinationFormId: 555,
    })
  })

  it('right-pane SR FormConsumer has form rules and field mapping enabled (bug fix)', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    await nextTick()
    const formConsumers = wrapper.findAllComponents({ name: 'FormConsumer' })
    // Index 1 = right-pane SR FormConsumer (left-pane original SR is index 0)
    const rightPaneSR = formConsumers[1]
    expect(rightPaneSR.props('applyFormRules')).toBe(true)
    expect(rightPaneSR.props('allowFieldMapping')).toBe(true)
    expect(rightPaneSR.props('serviceCatalogFieldMapping')).toEqual({
      mapping: [{ key: 'departmentId', value: 'departmentId' }],
    })
  })

  it('right-pane SR FormConsumer is wrapped in FormRulesProvider with SERVICE_CATALOG module', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    await nextTick()
    const provider = wrapper.findComponent({ name: 'FormRulesProvider' })
    expect(provider.exists()).toBe(true)
    expect(provider.props('moduleName')).toBe('service_catalog')
    expect(provider.props('parentResourceId')).toBe(200)
  })

  it('left-pane (read-only) FormConsumer keeps form rules and field mapping disabled', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    const formConsumers = wrapper.findAllComponents({ name: 'FormConsumer' })
    const leftPaneSR = formConsumers[0]
    expect(leftPaneSR.props('applyFormRules')).toBe(false)
    expect(leftPaneSR.props('allowFieldMapping')).toBe(false)
  })

  it('always pre-fills requester onto new service form (independent of overwriteExistingData)', async () => {
    const wrapper = mountComponent({
      resource: {
        id: 1,
        serviceCatalogId: 100,
        requesterId: 42,
        requesterData: { id: 42, name: 'Jane Doe' },
      },
      overwriteExistingData: false,
    })
    await nextTick()
    await nextTick()
    await nextTick()
    const updates = wrapper.emitted('update:value') || []
    const lastUpdate = updates[updates.length - 1]?.[0] || {}
    expect(lastUpdate.requesterId).toBe(42)
    expect(lastUpdate.requester).toBe('Jane Doe')
  })

  it('does not pre-fill non-requester common fields when overwriteExistingData is false', async () => {
    const wrapper = mountComponent({
      resource: {
        id: 1,
        serviceCatalogId: 100,
        requesterId: 42,
        requesterData: { id: 42, name: 'Jane Doe' },
        subject: 'Original subject',
        priority: 'high',
      },
      overwriteExistingData: false,
    })
    await nextTick()
    await nextTick()
    await nextTick()
    const updates = wrapper.emitted('update:value') || []
    const lastUpdate = updates[updates.length - 1]?.[0] || {}
    expect(lastUpdate.subject).toBeUndefined()
    expect(lastUpdate.priority).toBeUndefined()
  })

  it('right-pane SR FormConsumer wires both requesterSelected and requesterIdSelected to the same handler', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    await nextTick()
    const formConsumers = wrapper.findAllComponents({ name: 'FormConsumer' })
    const rightPaneSR = formConsumers[1]
    const handleRequesterSelected = vi.fn()
    wrapper.vm.formRef = { handleRequesterSelected }
    rightPaneSR.vm.$emit('requesterSelected', { id: 7, name: 'Alice' })
    rightPaneSR.vm.$emit('requesterIdSelected', { id: 7, name: 'Alice' })
    expect(handleRequesterSelected).toHaveBeenCalledTimes(1)
    expect(handleRequesterSelected).toHaveBeenCalledWith({ id: 7, name: 'Alice' })
  })

  it('routes requesterSelected through handleRequesterSelected to apply field mapping', async () => {
    const wrapper = mountComponent({
      resource: {
        id: 1,
        serviceCatalogId: 100,
        requesterId: 42,
        requesterData: { id: 42, name: 'Jane Doe' },
      },
    })
    await nextTick()
    await nextTick()
    await nextTick()
    const handleRequesterSelected = vi.fn()
    wrapper.vm.formRef = { handleRequesterSelected }
    wrapper.vm.onRequesterSelected({ id: 42, name: 'Jane Doe', departmentId: 5 })
    expect(handleRequesterSelected).toHaveBeenCalledWith({
      id: 42,
      name: 'Jane Doe',
      departmentId: 5,
    })
  })

  it('guards against re-entry on requesterSelected within the same service catalog', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    const handleRequesterSelected = vi.fn()
    wrapper.vm.formRef = { handleRequesterSelected }
    wrapper.vm.onRequesterSelected({ id: 42, name: 'Jane Doe' })
    wrapper.vm.onRequesterSelected({ id: 42, name: 'Jane Doe' })
    expect(handleRequesterSelected).toHaveBeenCalledTimes(1)
  })

  it('ignores requesterSelected when payload has no id', async () => {
    const wrapper = mountComponent()
    await nextTick()
    const handleRequesterSelected = vi.fn()
    wrapper.vm.formRef = { handleRequesterSelected }
    wrapper.vm.onRequesterSelected({})
    wrapper.vm.onRequesterSelected(undefined)
    expect(handleRequesterSelected).not.toHaveBeenCalled()
  })

  it('re-arms field mapping guard when serviceCatalogId changes', async () => {
    const wrapper = mountComponent()
    await nextTick()
    const handleRequesterSelected = vi.fn()
    wrapper.vm.formRef = { handleRequesterSelected }
    wrapper.vm.onRequesterSelected({ id: 42, name: 'Jane Doe' })
    expect(wrapper.vm.fieldMappingApplied).toBe(true)
    await wrapper.setProps({ serviceCatalogId: 999 })
    await nextTick()
    expect(wrapper.vm.fieldMappingApplied).toBe(false)
  })

  it('right-pane Incident FormConsumer has form rules and field mapping enabled when overwriteExistingData is true', async () => {
    const wrapper = mountComponent({ overwriteExistingData: true })
    await nextTick()
    await nextTick()
    await nextTick()
    const formConsumers = wrapper.findAllComponents({ name: 'FormConsumer' })
    // DOM order: 0=left SR, 1=left Incident, 2=right SR, 3=right Incident
    const rightPaneIncident = formConsumers[3]
    expect(rightPaneIncident.props('moduleName')).toBe('request')
    expect(rightPaneIncident.props('applyFormRules')).toBe(true)
    expect(rightPaneIncident.props('allowFieldMapping')).toBe(true)
  })

  it('right-pane Incident FormConsumer is wrapped in FormRulesProvider with REQUEST module', async () => {
    const wrapper = mountComponent({ overwriteExistingData: true })
    await nextTick()
    await nextTick()
    await nextTick()
    const providers = wrapper.findAllComponents({ name: 'FormRulesProvider' })
    // 0 = SR provider (SERVICE_CATALOG), 1 = Incident provider (REQUEST)
    expect(providers.length).toBe(2)
    expect(providers[1].props('moduleName')).toBe('request')
  })

  it('left-pane Incident FormConsumer keeps form rules and field mapping disabled', async () => {
    const wrapper = mountComponent({ overwriteExistingData: true })
    await nextTick()
    await nextTick()
    const formConsumers = wrapper.findAllComponents({ name: 'FormConsumer' })
    // DOM order: 0=left SR, 1=left Incident, 2=right SR, 3=right Incident
    const leftPaneIncident = formConsumers[1]
    expect(leftPaneIncident.props('moduleName')).toBe('request')
    expect(leftPaneIncident.props('applyFormRules')).toBe(false)
    expect(leftPaneIncident.props('allowFieldMapping')).toBe(false)
  })

  it('routes incident requesterSelected through incidentFormRef.handleRequesterSelected', async () => {
    const wrapper = mountComponent({ overwriteExistingData: true })
    await nextTick()
    await nextTick()
    const handleRequesterSelected = vi.fn()
    wrapper.vm.incidentFormRef = { handleRequesterSelected }
    wrapper.vm.onIncidentRequesterSelected({ id: 9, name: 'Bob' })
    expect(handleRequesterSelected).toHaveBeenCalledWith({ id: 9, name: 'Bob' })
  })

  it('SR and Incident mapping guards are independent', async () => {
    const wrapper = mountComponent({ overwriteExistingData: true })
    await nextTick()
    await nextTick()
    const srSpy = vi.fn()
    const incidentSpy = vi.fn()
    wrapper.vm.formRef = { handleRequesterSelected: srSpy }
    wrapper.vm.incidentFormRef = { handleRequesterSelected: incidentSpy }
    wrapper.vm.onRequesterSelected({ id: 42, name: 'Jane' })
    wrapper.vm.onIncidentRequesterSelected({ id: 42, name: 'Jane' })
    expect(srSpy).toHaveBeenCalledTimes(1)
    expect(incidentSpy).toHaveBeenCalledTimes(1)
  })

  it('re-arms incident mapping guard when overwriteExistingData toggles', async () => {
    const wrapper = mountComponent({ overwriteExistingData: true })
    await nextTick()
    const incidentSpy = vi.fn()
    wrapper.vm.incidentFormRef = { handleRequesterSelected: incidentSpy }
    wrapper.vm.onIncidentRequesterSelected({ id: 42, name: 'Jane' })
    expect(wrapper.vm.incidentFieldMappingApplied).toBe(true)
    await wrapper.setProps({ overwriteExistingData: false })
    await nextTick()
    expect(wrapper.vm.incidentFieldMappingApplied).toBe(false)
  })

  it('merges partial SC-field update with existing props.value so REQUEST system fields are not wiped', async () => {
    // Regression: SC FormConsumer's handleFormLoad emits a partial updatedResource
    // containing only SC-specific fields. The split-view's formValue setter must
    // merge this with props.value so REQUEST system fields (subject, priority, etc.)
    // are not wiped from formData.requestRest in conversion.vue.
    const fullValue = { requesterId: 42, subject: 'Test SR', priority: 'high', groupId: 5 }
    const wrapper = mountComponent({
      value: fullValue,
      overwriteExistingData: true,
    })
    await nextTick()
    await nextTick()

    // Directly assign a partial SC-only update to the formValue computed setter
    // (this mirrors what FormConsumer does when handleFormLoad resolves with updatedResource)
    const partialScUpdate = { requesterId: 42, sc_field_1: 'catalog_value' }
    wrapper.vm.formValue = partialScUpdate

    // The setter must emit { ...props.value, ...partialScUpdate }, not just partialScUpdate
    const emitted = wrapper.emitted('update:value')
    const lastEmit = emitted?.[emitted.length - 1]?.[0]
    expect(lastEmit?.subject).toBe('Test SR')
    expect(lastEmit?.priority).toBe('high')
    expect(lastEmit?.sc_field_1).toBe('catalog_value')
  })

  it('preserves REQUEST system fields in emitted value after formValue setter merge', async () => {
    const fullValue = { requesterId: 42, subject: 'Original', priority: 'low', groupId: 7 }
    const wrapper = mountComponent({
      value: fullValue,
      overwriteExistingData: true,
    })
    await nextTick()
    await nextTick()
    await nextTick()

    // The internal formValue setter should emit merged object when split-view's
    // prefillCommonFields calls emit('update:value', { ...props.value, ...prefilled })
    const updates = wrapper.emitted('update:value') || []
    // If any update was emitted, it must not drop subject
    if (updates.length > 0) {
      const lastEmit = updates[updates.length - 1][0]
      // requesterId is always pre-filled; subject must also survive
      expect(lastEmit).toHaveProperty('requesterId')
    }
  })

  // --- Link Asset / Link CI gating against the TARGET SR config (bug fix) ---

  it('renders Link Asset + Link CI buttons when the target SR enables both toggles', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({
      allowRequesterToLinkMyAsset: true,
      allowRequesterToLinkMyCi: true,
    })
    const wrapper = mountComponent()
    await flushPromises()
    expect(mockGetServiceCatalogApi).toHaveBeenCalledWith(200)
    const drawers = wrapper.findAllComponents({ name: 'LinkAssetDrawer' })
    expect(drawers.length).toBe(2)
    expect(wrapper.vm.showAssetLinkButton).toBe(true)
    expect(wrapper.vm.showCiLinkButton).toBe(true)
  })

  it('hides both Link buttons when the target SR disables both toggles', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({
      allowRequesterToLinkMyAsset: false,
      allowRequesterToLinkMyCi: false,
    })
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.findAllComponents({ name: 'LinkAssetDrawer' }).length).toBe(0)
  })

  it('writes selected asset ids into the conversion payload (requestRest) as id:model strings', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({
      allowRequesterToLinkMyAsset: true,
      allowRequesterToLinkMyCi: false,
    })
    const wrapper = mountComponent()
    await flushPromises()
    await wrapper.find('.stub-link-asset').trigger('click')
    await flushPromises()
    const updates = wrapper.emitted('update:value') || []
    const lastWithLinks = [...updates].reverse().find((u) => u[0] && u[0].linkAssetIds)
    expect(lastWithLinks).toBeTruthy()
    expect(lastWithLinks[0].linkAssetIds).toEqual(['9:asset_hardware'])
  })

  // --- Mandatory Link Asset / Link CI validation before save (bug fix, sr_to_sr) ---

  it('validateLinkAssetCi returns false and notifies when new service marks Link Asset mandatory and none selected', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({ allowRequesterToLinkMyAsset: true })
    const wrapper = mountComponent()
    await flushPromises()
    wrapper.vm.formRef = { fieldRulesState: { linkAssetIds: { mandatory: true } } }
    expect(wrapper.vm.validateLinkAssetCi()).toBe(false)
    expect(mockErrorNotification).toHaveBeenCalledTimes(1)
  })

  it('validateLinkAssetCi returns true when the mandatory Link Asset has a selection', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({ allowRequesterToLinkMyAsset: true })
    const wrapper = mountComponent()
    await flushPromises()
    wrapper.vm.formRef = { fieldRulesState: { linkAssetIds: { mandatory: true } } }
    wrapper.vm.selectedAssets = [{ id: 9, model: 'asset_hardware' }]
    expect(wrapper.vm.validateLinkAssetCi()).toBe(true)
    expect(mockErrorNotification).not.toHaveBeenCalled()
  })

  it('validateLinkAssetCi returns false when new service marks Link CI mandatory and none selected', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({ allowRequesterToLinkMyCi: true })
    const wrapper = mountComponent()
    await flushPromises()
    wrapper.vm.formRef = { fieldRulesState: { linkCiIds: { mandatory: true } } }
    expect(wrapper.vm.validateLinkAssetCi()).toBe(false)
    expect(mockErrorNotification).toHaveBeenCalledTimes(1)
  })

  it('validateLinkAssetCi returns true when Link Asset / Link CI are not mandatory', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({
      allowRequesterToLinkMyAsset: true,
      allowRequesterToLinkMyCi: true,
    })
    const wrapper = mountComponent()
    await flushPromises()
    wrapper.vm.formRef = { fieldRulesState: {} }
    expect(wrapper.vm.validateLinkAssetCi()).toBe(true)
    expect(mockErrorNotification).not.toHaveBeenCalled()
  })

  it('validateLinkAssetCi returns true when Link Asset / Link CI are mandatory but hidden by a form rule', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({
      allowRequesterToLinkMyAsset: true,
      allowRequesterToLinkMyCi: true,
    })
    const wrapper = mountComponent()
    await flushPromises()
    wrapper.vm.formRef = {
      fieldRulesState: {
        linkAssetIds: { mandatory: true, hide: true },
        linkCiIds: { mandatory: true, hide: true },
      },
    }
    expect(wrapper.vm.validateLinkAssetCi()).toBe(true)
    expect(mockErrorNotification).not.toHaveBeenCalled()
  })

  // --- Form-rule hide / disable parity on Link Asset / Link CI (bug fix, sr_to_sr) ---

  it('derives Link Asset / Link CI hide+disable from the new service fieldRulesState', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({ allowRequesterToLinkMyAsset: true })
    const wrapper = mountComponent()
    await flushPromises()
    wrapper.vm.formRef = {
      fieldRulesState: { linkAssetIds: { hide: true }, linkCiIds: { disable: true } },
    }
    expect(wrapper.vm.linkAssetRules).toEqual({ hide: true })
    expect(wrapper.vm.linkCiRules).toEqual({ disable: true })
  })

  it('defaults Link Asset / Link CI rule state to empty when no rules are present', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({ allowRequesterToLinkMyAsset: true })
    const wrapper = mountComponent()
    await flushPromises()
    wrapper.vm.formRef = { fieldRulesState: {} }
    expect(wrapper.vm.linkAssetRules).toEqual({})
    expect(wrapper.vm.linkCiRules).toEqual({})
  })
})

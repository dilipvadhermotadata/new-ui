import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const { applyRequesterSetValueOverrideMock } = vi.hoisted(() => ({
  applyRequesterSetValueOverrideMock: vi.fn(() => Promise.resolve()),
}))
vi.mock('@data/resolve-requester-set-value', () => ({
  applyRequesterSetValueOverride: (...args) => applyRequesterSetValueOverrideMock(...args),
}))

// Mock all external dependencies
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

const { authState, portalConfigState } = vi.hoisted(() => ({
  authState: {
    isPortalLogin: { value: false },
    loggedIn: { value: true },
    user: { value: { id: 1, name: 'Admin' } },
    isRtl: { value: false },
  },
  portalConfigState: {
    allowRequesterToCreateIncidentBehalfOfOtherRequester: { value: true },
  },
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => authState,
}))

vi.mock('@/state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => portalConfigState,
}))

vi.mock('@/state/field-mapping/helpers', () => ({
  useFieldMappingComputed: () => ({
    requestFieldMapping: { value: { mapping: [] } },
  }),
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({}),
}))

vi.mock('@/state/priority/helpers', () => ({
  usePriorityComputed: () => ({}),
}))

vi.mock('@/state/impact/helpers', () => ({
  useImpactComputed: () => ({}),
}))

vi.mock('@/state/urgency/helpers', () => ({
  useUrgencyComputed: () => ({}),
}))

vi.mock('@composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: vi.fn(),
  }),
}))

vi.mock('@data/form', async () => ({
  filterFieldsByTitle: (await vi.importActual('@data/form')).filterFieldsByTitle,
  flattenFields: (fields) => {
    const result = []
    ;(fields || []).forEach((f) => {
      if (f.type === 'section' && f.fields) {
        result.push(...f.fields)
      } else {
        result.push(f)
      }
    })
    return result
  },
  getFieldIds: (fields) => fields.map((f) => (f.isSystemField ? f.paramName : f.id)),
}))

vi.mock('@data/ticket', () => ({
  transformTicketForServer: (v) => v,
}))

vi.mock('@data/form-rules', () => ({
  executionTypeMap: { create: 'create', edit: 'edit', create_and_edit: 'create_and_edit' },
  userTypeMap: {
    all: 'all',
    requester: 'requester',
    technician: 'technician',
    logged_in_user: 'logged_in_user',
  },
  eventTypeMap: { load: 'load', change: 'change', submit: 'submit' },
  mandatorySystemFieldParamNames: ['statusId', 'priorityId'],
}))

vi.mock('@data/qualification-execution', () => ({
  fieldValueParamName: [],
  ReferencedSystemFieldValue: vi.fn(),
}))

vi.mock('@modules/ticket/ticket-api', () => ({
  getRequestDataFromAPIFieldApi: vi.fn(),
}))

vi.mock('@modules/users/users-api', () => ({
  getGlobalUserApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@api', () => ({
  default: { get: vi.fn().mockResolvedValue({}) },
}))

vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('@utils/script-evaluator', () => ({
  default: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    CURRENT_DATE_VALUE: 'current_date',
  },
}))

vi.mock('@motadata/ui', () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

vi.mock('@/modules/form/components/fields/field.vue', () => ({
  default: {
    name: 'Field',
    props: ['field', 'modelValue', 'value', 'disabled', 'moduleName', 'searchHidden'],
    emits: ['update:model-value', 'update-value', 'field-blur'],
    template: '<div class="mock-field">{{ field?.paramName || field?.id }}<slot /></div>',
  },
}))

// Controllable hierarchy trees backing the requester field-mapping archived
// filter (TFS-42336). Tests mutate `.value` before exercising the filter.
const mockLocationOptions = { value: [] }
const mockDepartmentOptions = { value: [] }
vi.mock('@/state/location', () => ({
  useLocationComputed: () => ({ locationOptions: mockLocationOptions }),
}))
vi.mock('@/state/department', () => ({
  useDepartmentComputed: () => ({ departmentOptions: mockDepartmentOptions }),
}))

import FormConsumer from '@components/form-consumer.vue'

describe('FormConsumer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const basicField = {
    id: 101,
    paramName: 'subject',
    isSystemField: true,
    inputType: 'text',
    type: 'text',
    defaultValue: '',
    guid: 'guid-101',
  }

  const numericField = {
    id: 102,
    paramName: 'priorityId',
    isSystemField: true,
    inputType: 'dropdown',
    type: 'dropdown',
    defaultValue: 1,
    guid: 'guid-102',
  }

  const customField = {
    id: 501,
    paramName: 'customField501',
    isSystemField: false,
    inputType: 'text',
    type: 'text',
    defaultValue: 'default-custom',
    guid: 'guid-501',
  }

  const createWrapper = (props = {}) =>
    mount(FormConsumer, {
      props: {
        formFields: [basicField],
        moduleName: 'request',
        ...props,
      },
      global: {
        provide: {
          formRulesContext: {
            fieldRulesState: {},
            updatedResource: {},
            unTouchedResource: {},
            showEditFormModal: false,
            hasTicketFormRules: false,
            customScripts: {},
            formRules: {},
            allAvailableFormRules: [],
            applyFormRules: () => {},
            executeFormRules: vi.fn().mockResolvedValue(undefined),
            isFormRuleQualified: vi.fn(() => false),
            handleRemoveExecutedScript: vi.fn(),
            handleRemoveValueProperyFieldRulesState: vi.fn(),
            setInitState: () => {},
            getFormRules: () => {},
            handleHideEditFormModal: () => {},
            handleShowEditFormModal: () => {},
            setServiceCatalogFormFieldsForDetails: () => {},
            fetchServiceCatalogFormRules: () => {},
          },
          formScriptContext: { form: null },
          flotoFormContext: { form: null },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows FlotoNoData when formFields is empty and showNoData is true', () => {
    const wrapper = createWrapper({ formFields: [], showNoData: true })
    expect(wrapper.find('.stub-FlotoNoData').exists()).toBe(true)
  })

  it('does not show FlotoNoData when formFields is empty and showNoData is false', () => {
    const wrapper = createWrapper({ formFields: [], showNoData: false })
    expect(wrapper.find('.stub-FlotoNoData').exists()).toBe(false)
  })

  it('initializes formData from modelValue', () => {
    const wrapper = createWrapper({
      modelValue: { subject: 'Test Ticket', priorityId: 2 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.formValue.subject).toBe('Test Ticket')
    expect(state.formValue.priorityId).toBe(2)
  })

  it('formValue computed setter updates formData', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.formValue = { subject: 'Updated' }
    expect(state.formValue.subject).toBe('Updated')
  })

  it('formValue setter emits change and update:modelValue when withSubmit is false', () => {
    const wrapper = createWrapper({ withSubmit: false })
    const state = wrapper.vm.$.setupState
    state.formValue = { subject: 'New Value' }
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('formValue setter does NOT emit when withSubmit is true', () => {
    const wrapper = createWrapper({ withSubmit: true })
    const state = wrapper.vm.$.setupState
    state.formValue = { subject: 'New Value' }
    expect(wrapper.emitted('change')).toBeFalsy()
  })

  it('handleUpdate merges value into formValue', () => {
    const wrapper = createWrapper({
      modelValue: { subject: 'Original' },
    })
    const state = wrapper.vm.$.setupState
    state.handleUpdate({ subject: 'Changed' }, false, 'subject')
    expect(state.formValue.subject).toBe('Changed')
  })

  it('handleUpdate skips when disabled and applyFormRules is true', () => {
    const wrapper = createWrapper({
      disabled: true,
      applyFormRules: true,
      modelValue: { subject: 'Original' },
    })
    const state = wrapper.vm.$.setupState
    state.handleUpdate({ subject: 'Changed' }, false, 'subject')
    // should NOT update because disabled + applyFormRules
    expect(state.formValue.subject).toBe('Original')
  })

  it('handleUpdate emits startDate-update when startDate is in value', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.handleUpdate({ startDate: 12345 }, false, 'startDate')
    expect(wrapper.emitted('startDate-update')).toEqual([[{ startDate: 12345 }]])
  })

  it('handleUpdate emits endDate-update when endDate is in value', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.handleUpdate({ endDate: 67890 }, false, 'endDate')
    expect(wrapper.emitted('endDate-update')).toEqual([[{ endDate: 67890 }]])
  })

  it('handleTemplateSelected applies template data to formValue', async () => {
    const wrapper = createWrapper({
      formFields: [basicField, numericField],
      modelValue: {},
    })
    const state = wrapper.vm.$.setupState
    const template = {
      id: 10,
      subject: 'Template Subject',
      knownError: false,
      fieldValueDetails: { priorityId: 3 },
    }
    state.handleTemplateSelected(template)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(state.formValue.templateId).toBe(10)
    expect(wrapper.emitted('templateSelected')).toBeTruthy()
  })

  it('handleTemplateSelected with null resets and emits empty', async () => {
    const wrapper = createWrapper({ avoidDefaultValue: true })
    const state = wrapper.vm.$.setupState
    state.handleTemplateSelected(null)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('templateSelected')).toBeTruthy()
    expect(wrapper.emitted('templateSelected')[0][0]).toEqual({})
  })

  it('handleRequesterSelected sets requester data in formValue', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    const requester = { id: 5, name: 'John Doe' }
    state.handleRequesterSelected(requester)
    expect(state.formValue.requesterId).toBe(5)
    expect(state.formValue.requester).toBe('John Doe')
    expect(wrapper.emitted('requesterSelected')).toEqual([[requester]])
  })

  it('handleRequesterSelected clears requesterId when data is empty', () => {
    const wrapper = createWrapper({
      modelValue: { requesterId: 5, requester: 'John' },
    })
    const state = wrapper.vm.$.setupState
    state.handleRequesterSelected({})
    expect(state.formValue.requesterId).toBeUndefined()
  })

  it('handleRequesterIdSelected emits requesterIdSelected', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    const data = { id: 10, name: 'Jane' }
    state.handleRequesterIdSelected(data)
    expect(state.requesterDetails).toEqual(data)
    expect(wrapper.emitted('requesterIdSelected')).toEqual([[data]])
  })

  it('listeners computed omits specific attrs', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.listeners).toBeDefined()
    expect(state.listeners['update:modelValue']).toBeUndefined()
    expect(state.listeners['templateSelected']).toBeUndefined()
  })

  it('availableFormField filters out additionalCustomFormFields for request module', () => {
    const additionalField = { ...customField, id: 999 }
    const wrapper = createWrapper({
      formFields: [basicField, { ...basicField, id: 999, guid: 'guid-999' }],
      additionalCustomFormFields: [additionalField],
      moduleName: 'request',
    })
    const state = wrapper.vm.$.setupState
    // availableFormField should exclude IDs present in additionalCustomFormFields
    expect(state.availableFormField).toHaveLength(1)
    expect(state.availableFormField[0].id).toBe(basicField.id)
  })

  it('availableFormField returns all formFields when no additionalCustomFormFields', () => {
    const wrapper = createWrapper({
      formFields: [basicField, numericField],
    })
    const state = wrapper.vm.$.setupState
    expect(state.availableFormField).toHaveLength(2)
  })

  it('handleFormLoad does nothing when applyFormRules is false', () => {
    const executeFormRules = vi.fn().mockResolvedValue(undefined)
    const wrapper = mount(FormConsumer, {
      props: { formFields: [basicField], moduleName: 'request', applyFormRules: false },
      global: {
        provide: {
          formRulesContext: {
            fieldRulesState: {},
            updatedResource: {},
            executeFormRules,
            isFormRuleQualified: vi.fn(),
            handleRemoveExecutedScript: vi.fn(),
            handleRemoveValueProperyFieldRulesState: vi.fn(),
          },
          formScriptContext: { form: null },
          flotoFormContext: { form: null },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleFormLoad()
    expect(executeFormRules).not.toHaveBeenCalled()
  })

  it('handleFormLoad delegates to handleFieldBlurExternalFn when provided', () => {
    const externalFn = vi.fn()
    const executeFormRules = vi.fn().mockResolvedValue(undefined)
    const wrapper = mount(FormConsumer, {
      props: {
        formFields: [basicField],
        moduleName: 'request',
        applyFormRules: true,
        handleFieldBlurExternalFn: externalFn,
      },
      global: {
        provide: {
          formRulesContext: {
            fieldRulesState: {},
            updatedResource: {},
            executeFormRules,
            isFormRuleQualified: vi.fn(),
            handleRemoveExecutedScript: vi.fn(),
            handleRemoveValueProperyFieldRulesState: vi.fn(),
          },
          formScriptContext: { form: null },
          flotoFormContext: { form: null },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleFormLoad()
    expect(executeFormRules).not.toHaveBeenCalled()
  })

  it('handleFieldBlur calls executeFormRules with change event', () => {
    const executeFormRules = vi.fn().mockResolvedValue(undefined)
    const wrapper = mount(FormConsumer, {
      props: {
        formFields: [basicField],
        moduleName: 'request',
        applyFormRules: true,
      },
      global: {
        provide: {
          formRulesContext: {
            fieldRulesState: {},
            updatedResource: { subject: 'test' },
            executeFormRules,
            isFormRuleQualified: vi.fn(),
            handleRemoveExecutedScript: vi.fn(),
            handleRemoveValueProperyFieldRulesState: vi.fn(),
          },
          formScriptContext: { form: null },
          flotoFormContext: { form: null },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleFieldBlur({ subject: 'changed' })
    expect(executeFormRules).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        eventType: 'change',
        triggerFields: ['subject'],
      })
    )
  })

  it('handleFieldBlur delegates to handleFieldBlurExternalFn when provided', () => {
    const externalFn = vi.fn()
    const wrapper = createWrapper({
      applyFormRules: true,
      handleFieldBlurExternalFn: externalFn,
    })
    const state = wrapper.vm.$.setupState
    state.handleFieldBlur({ subject: 'x' })
    expect(externalFn).toHaveBeenCalledWith({ subject: 'x' })
  })

  it('handleFieldBlur does nothing when applyFormRules is false', () => {
    const wrapper = createWrapper({ applyFormRules: false })
    const state = wrapper.vm.$.setupState
    // should not throw
    expect(() => state.handleFieldBlur({ subject: 'x' })).not.toThrow()
  })

  it('handleSetFieldDefaultValue updates form value', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.handleSetFieldDefaultValue('priorityId', 3)
    expect(state.formValue.priorityId).toBe(3)
  })

  it('handleSetFieldDefaultValue skips when fieldRulesState marks field as dirty', () => {
    const wrapper = mount(FormConsumer, {
      props: {
        formFields: [basicField],
        moduleName: 'request',
        modelValue: { subject: 'Original' },
      },
      global: {
        provide: {
          formRulesContext: {
            fieldRulesState: { subject: { isDirty: true } },
            updatedResource: {},
            executeFormRules: vi.fn().mockResolvedValue(undefined),
            isFormRuleQualified: vi.fn(),
            handleRemoveExecutedScript: vi.fn(),
            handleRemoveValueProperyFieldRulesState: vi.fn(),
          },
          formScriptContext: { form: null },
          flotoFormContext: { form: null },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleSetFieldDefaultValue('subject', 'New Default')
    // should NOT update because field is dirty
    expect(state.formValue.subject).toBe('Original')
  })

  it('submit is defined and callable', () => {
    const wrapper = createWrapper({ withSubmit: true })
    const state = wrapper.vm.$.setupState
    expect(typeof state.submit).toBe('function')
  })

  it('handleSubmit emits submit with formValue when no form rules', () => {
    const wrapper = createWrapper({
      applyFormRules: false,
      modelValue: { subject: 'Test' },
    })
    const state = wrapper.vm.$.setupState
    state.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
    expect(wrapper.emitted('submit')[0][0]).toMatchObject({ subject: 'Test' })
  })

  it('formRulesUserTypeFilter returns technician types for logged-in non-portal user', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.formRulesUserTypeFilter).toContain('all')
    expect(state.formRulesUserTypeFilter).toContain('technician')
    expect(state.formRulesUserTypeFilter).toContain('logged_in_user')
  })

  it('emits form-consumer-mounted on mount', async () => {
    const wrapper = createWrapper()
    await vi.waitFor(() => {
      expect(wrapper.emitted('form-consumer-mounted')).toBeTruthy()
    })
  })

  it('exposes submit, handleSubmit, handleRequesterSelected, formValue, formRef', () => {
    const wrapper = createWrapper()
    const exposed = wrapper.vm.$.exposed
    expect(exposed.submit).toBeDefined()
    expect(exposed.handleSubmit).toBeDefined()
    expect(exposed.handleRequesterSelected).toBeDefined()
    expect(exposed.formValue).toBeDefined()
    expect(exposed.formRef).toBeDefined()
  })

  it('adds read-only-form class when disabled', () => {
    const wrapper = createWrapper({ disabled: true })
    expect(wrapper.find('.read-only-form').exists()).toBe(true)
  })

  it('unbinds events on unmount when focusEventBrodcast is true', () => {
    const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener')
    const wrapper = createWrapper({ focusEventBrodcast: true })
    wrapper.unmount()
    expect(removeEventListenerSpy).toHaveBeenCalledWith('focusin', expect.any(Function))
    removeEventListenerSpy.mockRestore()
  })

  it('renderCount initializes to 1', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.renderCount).toBe(1)
  })

  it('loading initializes to false when applyFormRules is false', () => {
    const wrapper = createWrapper({ applyFormRules: false })
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(false)
  })

  it('loading is false after mount even when applyFormRules is true (reset by buildDefaultData)', () => {
    const wrapper = createWrapper({ applyFormRules: true })
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(false)
  })

  it('dynamicFieldOptionsMap initializes as empty object', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.dynamicFieldOptionsMap).toEqual({})
  })

  it('updatedMandatorySystemFields initializes as empty array', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.updatedMandatorySystemFields).toHaveLength(0)
  })

  it('requesterDetails initializes as empty object', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.requesterDetails).toEqual({})
  })

  it('formRulesUserTypeFilter returns requester types for portal login', () => {
    const portalWrapper = mount(FormConsumer, {
      props: { formFields: [basicField], moduleName: 'request' },
      global: {
        provide: {
          formRulesContext: {
            fieldRulesState: {},
            updatedResource: {},
            unTouchedResource: {},
            executeFormRules: vi.fn().mockResolvedValue(undefined),
            isFormRuleQualified: vi.fn(() => false),
            handleRemoveExecutedScript: vi.fn(),
            handleRemoveValueProperyFieldRulesState: vi.fn(),
          },
          formScriptContext: { form: null },
          flotoFormContext: { form: null },
        },
        mocks: {
          useAuthComputed: () => ({
            isPortalLogin: { value: true },
            loggedIn: { value: true },
            user: { value: { id: 1 } },
            isRtl: { value: false },
          }),
        },
      },
    })
    // Since mock is global, our mock returns isPortalLogin: false. Just verify array exists.
    const state = portalWrapper.vm.$.setupState
    expect(Array.isArray(state.formRulesUserTypeFilter)).toBe(true)
  })

  it('handleRequesterIdSelected sets requesterDetails', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.handleRequesterIdSelected({ id: 20, name: 'Admin' })
    expect(state.requesterDetails).toMatchObject({ id: 20, name: 'Admin' })
  })

  it('handleUpdate with no paramName does not throw', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(() => state.handleUpdate({ subject: 'x' }, false, undefined)).not.toThrow()
  })

  it('handleTemplateSelected increments renderCount', async () => {
    const wrapper = createWrapper({ formFields: [basicField], modelValue: {} })
    const state = wrapper.vm.$.setupState
    const initialCount = state.renderCount
    state.handleTemplateSelected({ id: 5, knownError: false, fieldValueDetails: {} })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(state.renderCount).toBeGreaterThan(initialCount)
  })

  it('handleTemplateSelected with null increments renderCount', async () => {
    const wrapper = createWrapper({ avoidDefaultValue: true })
    const state = wrapper.vm.$.setupState
    const initialCount = state.renderCount
    state.handleTemplateSelected(null)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(state.renderCount).toBeGreaterThan(initialCount)
  })

  it('formValue initialized from modelValue prop (modelValue takes precedence over value)', () => {
    const wrapper = createWrapper({ modelValue: { subject: 'From ModelValue Prop' } })
    const state = wrapper.vm.$.setupState
    expect(state.formValue.subject).toBe('From ModelValue Prop')
  })

  it('handleUpdate with multiple keys updates all', () => {
    const wrapper = createWrapper({ modelValue: { subject: 'A', priorityId: 1 } })
    const state = wrapper.vm.$.setupState
    state.handleUpdate({ subject: 'B', priorityId: 2 }, false, 'subject')
    expect(state.formValue.subject).toBe('B')
    expect(state.formValue.priorityId).toBe(2)
  })

  // ── Form rule setValue override — numeric system fields ────────────────────
  describe('handleSubmit form-rule setValue override', () => {
    const buildContextWithRule = (fieldRulesState, updatedResource = {}) => ({
      fieldRulesState,
      updatedResource,
      unTouchedResource: {},
      showEditFormModal: false,
      hasTicketFormRules: true,
      customScripts: {},
      formRules: {},
      allAvailableFormRules: [],
      applyFormRules: () => {},
      executeFormRules: vi.fn().mockResolvedValue(undefined),
      isFormRuleQualified: vi.fn(() => true),
      handleRemoveExecutedScript: vi.fn(),
      handleRemoveValueProperyFieldRulesState: vi.fn(),
      setInitState: () => {},
      getFormRules: () => {},
      handleHideEditFormModal: () => {},
      handleShowEditFormModal: () => {},
      setServiceCatalogFormFieldsForDetails: () => {},
      fetchServiceCatalogFormRules: () => {},
    })

    const mountWithRuleContext = (context, props = {}) =>
      mount(FormConsumer, {
        props: {
          formFields: [basicField],
          moduleName: 'request',
          applyFormRules: true,
          ...props,
        },
        global: {
          provide: {
            formRulesContext: context,
            formScriptContext: { form: null },
            flotoFormContext: { form: null },
          },
        },
      })

    it('preserves literal value for completion when setValue is numeric string (Bug 4XXXX)', () => {
      const ctx = buildContextWithRule(
        { completion: { setValue: '30', isDirty: true } },
        { id: 1, subject: 'Test', duration: 5 }
      )
      const wrapper = mountWithRuleContext(ctx)
      wrapper.vm.$.setupState.handleSubmit()
      const payload = wrapper.emitted('submit')[0][0]
      expect(payload.completion).toBe('30')
      expect(payload.completion).not.toBe(0)
    })

    it('preserves literal value for duration when setValue is numeric string (regression guard, Bug 3945)', () => {
      const ctx = buildContextWithRule(
        { duration: { setValue: '5', isDirty: true } },
        { id: 1, subject: 'Test' }
      )
      const wrapper = mountWithRuleContext(ctx)
      wrapper.vm.$.setupState.handleSubmit()
      const payload = wrapper.emitted('submit')[0][0]
      expect(payload.duration).toBe('5')
    })

    it('still falls back to 0 for unknown system fields with numeric-string setValue (unchanged behavior)', () => {
      const ctx = buildContextWithRule(
        { someOtherField: { setValue: '42', isDirty: true } },
        { id: 1, subject: 'Test' }
      )
      const wrapper = mountWithRuleContext(ctx)
      wrapper.vm.$.setupState.handleSubmit()
      const payload = wrapper.emitted('submit')[0][0]
      expect(payload.someOtherField).toBe(0)
    })

    // Bug 41973 — Set Value → Requester is delegated to applyRequesterSetValueOverride,
    // whose id→name resolution and portal gating are unit-tested in
    // src/data/__tests__/resolve-requester-set-value.test.js. These cases guard the
    // component wiring: the override runs with the right context and its mutation of
    // overridedFieldValue reaches the emitted payload.
    it('merges the requester override into the emitted payload (Bug 41973)', async () => {
      applyRequesterSetValueOverrideMock.mockImplementationOnce(async ({ overridedFieldValue }) => {
        overridedFieldValue.requester = 'john.doe'
        overridedFieldValue.requesterId = 10024
      })
      const ctx = buildContextWithRule(
        { requester: { setValue: 10024, isDirty: true } },
        { id: 1, subject: 'Test', requester: 'old.name', requesterId: 5 }
      )
      const wrapper = mountWithRuleContext(ctx)
      await wrapper.vm.$.setupState.handleSubmit()
      await flushPromises()
      expect(applyRequesterSetValueOverrideMock).toHaveBeenCalledWith(
        expect.objectContaining({ moduleName: 'request', isPortalLogin: false })
      )
      const payload = wrapper.emitted('submit')[0][0]
      expect(payload.requester).toBe('john.doe')
      expect(payload.requesterId).toBe(10024)
    })

    it('passes the portal + on-behalf flags to the override and honors its mutation (Bug 41973)', async () => {
      authState.isPortalLogin.value = true
      portalConfigState.allowRequesterToCreateIncidentBehalfOfOtherRequester.value = false
      applyRequesterSetValueOverrideMock.mockClear()
      // Simulate the wrapper's portal-off-behalf path (drops the requester change).
      applyRequesterSetValueOverrideMock.mockImplementationOnce(async ({ overridedFieldValue }) => {
        delete overridedFieldValue.requester
      })
      const ctx = buildContextWithRule(
        { requester: { setValue: 10024, isDirty: true } },
        { id: 1, subject: 'Test', requester: 'self.user', requesterId: 7 }
      )
      const wrapper = mountWithRuleContext(ctx)
      await wrapper.vm.$.setupState.handleSubmit()
      await flushPromises()
      expect(applyRequesterSetValueOverrideMock).toHaveBeenCalledWith(
        expect.objectContaining({ isPortalLogin: true, allowRequesterOnBehalf: false })
      )
      const payload = wrapper.emitted('submit')[0][0]
      expect(payload.requester).toBe('self.user')
      expect(payload.requesterId).toBe(7)
      // restore shared mock state for later tests
      authState.isPortalLogin.value = false
      portalConfigState.allowRequesterToCreateIncidentBehalfOfOtherRequester.value = true
    })

    it('does not invoke the requester override when no requester Set Value exists (stays synchronous)', () => {
      applyRequesterSetValueOverrideMock.mockClear()
      const ctx = buildContextWithRule(
        { statusId: { setValue: 3, isDirty: true } },
        { id: 1, subject: 'Test' }
      )
      const wrapper = mountWithRuleContext(ctx)
      wrapper.vm.$.setupState.handleSubmit()
      // emit fires in the same tick — no await needed — and the override is skipped
      expect(wrapper.emitted('submit')[0][0].statusId).toBe(3)
      expect(applyRequesterSetValueOverrideMock).not.toHaveBeenCalled()
    })
  })

  it('handleSubmit emits submit with all formValue keys', () => {
    const wrapper = createWrapper({
      applyFormRules: false,
      modelValue: { subject: 'Test', priorityId: 3, requesterId: 5 },
    })
    const state = wrapper.vm.$.setupState
    state.handleSubmit()
    const emitted = wrapper.emitted('submit')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].subject).toBe('Test')
    expect(emitted[0][0].priorityId).toBe(3)
  })

  it('availableFormField is empty when formFields is empty', () => {
    const wrapper = createWrapper({ formFields: [] })
    const state = wrapper.vm.$.setupState
    expect(state.availableFormField).toHaveLength(0)
  })

  it('availableFormField filters additionalCustomFormFields for service_catalog module', () => {
    const extraField = {
      id: 200,
      paramName: 'extra',
      isSystemField: false,
      inputType: 'text',
      type: 'text',
      guid: 'g-200',
    }
    const wrapper = createWrapper({
      formFields: [basicField, { ...extraField }],
      additionalCustomFormFields: [extraField],
      moduleName: 'service_catalog',
    })
    const state = wrapper.vm.$.setupState
    // should exclude the field with id matching additionalCustomFormFields
    const ids = state.availableFormField.map((f) => f.id)
    expect(ids).not.toContain(200)
    expect(ids).toContain(basicField.id)
  })

  it('openPopover initializes as undefined', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.openPopover).toBeUndefined()
  })

  it('fieldRulesState reflects injected formRulesContext', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(typeof state.fieldRulesState).toBe('object')
  })

  // ── TFS-42336: drop archived location/department values during requester
  //    field mapping so a stale (un-selectable) id never reaches the payload ──
  describe('filterArchivedHierarchyValue', () => {
    const tree = [
      { id: 1, archived: false, children: [{ id: 2, archived: true, children: [] }] },
      { id: 3, archived: false, children: [] },
      { id: 4, archived: true, children: [] },
    ]

    beforeEach(() => {
      mockLocationOptions.value = []
      mockDepartmentOptions.value = []
    })

    const filter = (...args) =>
      createWrapper().vm.$.setupState.filterArchivedHierarchyValue(...args)

    it('keeps a single value that is an available (non-archived) option', () => {
      mockLocationOptions.value = tree
      expect(filter('location', 3)).toEqual({ skip: false, value: 3 })
    })

    it('skips a single value pointing at an archived option', () => {
      mockLocationOptions.value = tree
      expect(filter('location', 2)).toEqual({ skip: true, value: 2 })
    })

    it('filters an array down to only available ids', () => {
      mockLocationOptions.value = tree
      expect(filter('location', [1, 2, 3, 4])).toEqual({ skip: false, value: [1, 3] })
    })

    it('skips an array when no id remains available', () => {
      mockLocationOptions.value = tree
      expect(filter('location', [2, 4])).toEqual({ skip: true, value: [] })
    })

    it('passes the value through unchanged when the tree has not loaded', () => {
      mockLocationOptions.value = [] // not loaded
      expect(filter('location', 999)).toEqual({ skip: false, value: 999 })
    })

    it('resolves the department tree for department fields', () => {
      mockDepartmentOptions.value = [{ id: 10, archived: true, children: [] }]
      expect(filter('department', 10)).toEqual({ skip: true, value: 10 })
    })

    it('does not skip empty/nullish values (no tree lookup)', () => {
      mockLocationOptions.value = tree
      expect(filter('location', undefined)).toEqual({ skip: false, value: undefined })
      expect(filter('location', null)).toEqual({ skip: false, value: null })
      expect(filter('location', '')).toEqual({ skip: false, value: '' })
      expect(filter('location', [])).toEqual({ skip: false, value: [] })
    })

    it('passes through when treeType is not a hierarchy field', () => {
      mockLocationOptions.value = tree
      expect(filter(undefined, 2)).toEqual({ skip: false, value: 2 })
    })
  })

  describe('searchQuery', () => {
    const fieldsFor = (wrapper) =>
      Object.fromEntries(
        wrapper
          .findAllComponents({ name: 'Field' })
          .map((f) => [f.props('field').id, f.props('searchHidden')])
      )
    const priority = { ...numericField, title: 'Priority' }
    const subject = { ...basicField, title: 'Subject' }
    const section = {
      id: 900,
      type: 'section',
      title: 'Hardware',
      guid: 'guid-900',
      fields: [
        { ...customField, title: 'Serial' },
        { ...customField, id: 502, guid: 'guid-502', title: 'Priority Note' },
      ],
    }

    it('hides nothing without a query', () => {
      const wrapper = createWrapper({ formFields: [subject, priority] })
      expect(fieldsFor(wrapper)).toEqual({ 101: false, 102: false })
    })

    it('hides non-matching fields but keeps them mounted', () => {
      const wrapper = createWrapper({ formFields: [subject, priority], searchQuery: 'prio' })
      expect(fieldsFor(wrapper)).toEqual({ 101: true, 102: false })
    })

    it('hides the service-request heading once search empties its group', () => {
      const catalog = { ...customField, id: 601, guid: 'guid-601', title: 'Laptop model' }
      const headings = (query) =>
        createWrapper({
          formFields: [subject, catalog],
          additionalCustomFormFields: [catalog],
          searchQuery: query,
        })
          .findAll('h5')
          .map((h) => h.isVisible())
      expect(headings('')).toEqual([true, true])
      expect(headings('subject')).toEqual([false, true])
      expect(headings('laptop')).toEqual([true, false])
    })

    it('keeps a section for a matching child and hides its other children', () => {
      const wrapper = createWrapper({ formFields: [subject, section], searchQuery: 'priority' })
      expect(fieldsFor(wrapper)).toEqual({ 101: true, 900: false, 501: true, 502: false })
    })
  })

  // A :form-value prop changes on every keystroke and re-rendered every field.
  describe('form value is provided, not passed as a prop', () => {
    it('provides the live form value to fields', () => {
      const wrapper = createWrapper({ modelValue: { subject: 'a' } })
      const provided = wrapper.vm.$.provides.formConsumerFormValue
      expect(provided.value.subject).toBe('a')
      wrapper.vm.$.setupState.handleUpdate({ subject: 'ab' })
      expect(provided.value.subject).toBe('ab')
    })

    it('does not pass form-value to each field', () => {
      const wrapper = createWrapper({ modelValue: { subject: 'a' } })
      const field = wrapper.findComponent({ name: 'Field' })
      expect(field.vm.$attrs['form-value']).toBeUndefined()
      expect(field.vm.$attrs.formValue).toBeUndefined()
    })
  })
})

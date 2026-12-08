import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// TFS-50968 — Requester field mapping must copy a multi-select requester-referenced
// custom field's saved array onto the request form, instead of overwriting it with
// the selected requester's (single) manager id.
//
// A requester-referenced custom field normally auto-fills with the requester's
// manager (a single id). handleApplyFieldMapping applied that manager-fill to EVERY
// requester-referenced custom field — including multi-select ones — so a multi-select
// requester field received a scalar manager id and rendered blank. The fix limits the
// manager-fill to non-multi-select requester fields; multi-select ones take the mapped
// array value saved on the user's profile.

const mappingState = { value: { mapping: [] } }

vi.mock('@data/resolve-requester-set-value', () => ({
  applyRequesterSetValueOverride: vi.fn(() => Promise.resolve()),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
    loggedIn: { value: true },
    user: { value: { id: 1, name: 'Admin' } },
    isRtl: { value: false },
  }),
}))
vi.mock('@/state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({
    allowRequesterToCreateIncidentBehalfOfOtherRequester: { value: true },
  }),
}))
vi.mock('@/state/field-mapping/helpers', () => ({
  useFieldMappingComputed: () => ({ requestFieldMapping: mappingState }),
}))
vi.mock('@/state/status/helpers', () => ({ useStatusComputed: () => ({}) }))
vi.mock('@/state/priority/helpers', () => ({ usePriorityComputed: () => ({}) }))
vi.mock('@/state/impact/helpers', () => ({ useImpactComputed: () => ({}) }))
vi.mock('@/state/urgency/helpers', () => ({ useUrgencyComputed: () => ({}) }))
vi.mock('@composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: vi.fn() }),
}))
vi.mock('@data/form', () => ({
  flattenFields: (fields) => {
    const result = []
    ;(fields || []).forEach((f) => {
      if (f.type === 'section' && f.fields) result.push(...f.fields)
      else result.push(f)
    })
    return result
  },
  getFieldIds: (fields) => fields.map((f) => (f.isSystemField ? f.paramName : f.id)),
}))
vi.mock('@data/ticket', () => ({ transformTicketForServer: (v) => v }))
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
vi.mock('@modules/ticket/ticket-api', () => ({ getRequestDataFromAPIFieldApi: vi.fn() }))
vi.mock('@modules/users/users-api', () => ({ getGlobalUserApi: vi.fn().mockResolvedValue({}) }))
vi.mock('@api', () => ({ default: { get: vi.fn().mockResolvedValue({}) } }))
vi.mock('@utils/emitter', () => ({ default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() } }))
vi.mock('@utils/script-evaluator', () => ({ default: vi.fn().mockResolvedValue(undefined) }))
vi.mock('@utils/copy-to-clipboard', () => ({ copyToClipboard: vi.fn() }))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    CURRENT_DATE_VALUE: 'current_date',
  },
}))
vi.mock('@motadata/ui', () => ({ successToast: vi.fn(), errorToast: vi.fn() }))
vi.mock('@/modules/form/components/fields/field.vue', () => ({
  default: {
    name: 'Field',
    props: ['field', 'modelValue', 'value', 'disabled', 'moduleName'],
    emits: ['update:model-value', 'update-value', 'field-blur'],
    template: '<div class="mock-field">{{ field?.paramName || field?.id }}</div>',
  },
}))
vi.mock('@/state/location', () => ({
  useLocationComputed: () => ({ locationOptions: { value: [] } }),
}))
vi.mock('@/state/department', () => ({
  useDepartmentComputed: () => ({ departmentOptions: { value: [] } }),
}))

import FormConsumer from '@components/form-consumer.vue'

// Request-form fields mirroring the real repro: custom-as-system reference fields.
const sysRef = (id, title, inputType, fieldReferenceType) => ({
  id,
  title,
  isSystemField: false,
  type: inputType,
  inputType,
  fieldResolutionType: 'system_field',
  fieldReferenceType,
  guid: `guid-${id}`,
})
const requesterMulti = sysRef(
  325,
  'New Multi-Select Dropdown 2',
  'multiSelectDropdown',
  'requester'
)
const technicianMulti = sysRef(
  329,
  'New Multi-Select Dropdown t',
  'multiSelectDropdown',
  'technician'
)
const technicianSingle = sysRef(324, 'New Dropdown 1', 'dropdown', 'technician')
const requesterSingle = sysRef(326, 'New Dropdown 2', 'dropdown', 'requester')

const createWrapper = (props = {}) =>
  mount(FormConsumer, {
    props: {
      formFields: [requesterMulti, technicianMulti, technicianSingle, requesterSingle],
      moduleName: 'request',
      allowFieldMapping: true,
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

describe('FormConsumer — requester field mapping (TFS-50968)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mappingState.value = {
      mapping: [
        { key: '322', value: '325' }, // user requester-multi  -> request requester-multi
        { key: '328', value: '329' }, // user technician-multi -> request technician-multi
        { key: '323', value: '324' }, // user technician-single-> request technician-single
        { key: 'managerId', value: '326' }, // manager          -> request requester-single
      ],
    }
  })

  // jitendra: managerId 14, with saved multi-select values on the user profile.
  const requester = {
    id: 4,
    name: 'jitendra',
    managerId: 14,
    managerName: 14,
    fieldValueDetails: { 322: [9, 10], 328: [1, 4, 5, 18], 323: 1 },
  }

  it('copies the saved array onto a MULTI-SELECT requester-referenced field (the bug)', async () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.handleApplyFieldMapping(requester)
    await nextTick()
    await nextTick()
    // Must be the user's saved array — NOT the scalar manager id (14).
    expect(state.formValue[325]).toEqual([9, 10])
    expect(state.formValue.fieldValueDetails[325]).toEqual([9, 10])
  })

  it('still fills a SINGLE-SELECT requester-referenced field with the manager id (no regression)', async () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.handleApplyFieldMapping(requester)
    await nextTick()
    await nextTick()
    expect(state.formValue[326]).toBe(14)
  })

  it('copies arrays/scalars for technician-referenced fields unchanged', async () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.handleApplyFieldMapping(requester)
    await nextTick()
    await nextTick()
    expect(state.formValue[329]).toEqual([1, 4, 5, 18])
    expect(state.formValue[324]).toBe(1)
  })
})

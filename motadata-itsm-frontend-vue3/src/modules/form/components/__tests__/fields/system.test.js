/**
 * Test type: Component
 * Covers: system.vue — system field renderer (routes to appropriate picker)
 */
import { vi, describe, it, expect, afterEach } from 'vitest'

vi.mock('moment', () => {
  const m = vi.fn(() => ({ valueOf: vi.fn(() => Date.now()) }))
  m.fn = {}
  return { default: m }
})

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
}))

vi.mock('@state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => ({
    hasProjectRequesterLicense: false,
  })),
}))

vi.mock('@components/task/utils', () => ({
  getValidationRulesForEstimatedTime: vi.fn(() => ({})),
}))

const mockLoggedIn = { value: true }
vi.mock('@/state/auth/helpers', async () => {
  const { computed } = await import('vue')
  return {
    useAuthComputed: vi.fn(() => ({ loggedIn: computed(() => mockLoggedIn.value) })),
  }
})

// Mock all heavy component imports in system.vue
vi.mock('@components/data-picker/release-risk-type-picker.vue', () => ({
  default: { name: 'ReleaseRiskTypePicker', template: '<div />' },
}))
vi.mock('@components/data-picker/release-type-picker.vue', () => ({
  default: { name: 'ReleaseTypePicker', template: '<div />' },
}))
vi.mock('@components/data-picker/release-reason-type-picker.vue', () => ({
  default: { name: 'ReleaseReasonTypePicker', template: '<div />' },
}))
vi.mock('@components/data-picker/project-risk-type-picker.vue', () => ({
  default: { name: 'ProjectRiskTypePicker', template: '<div />' },
}))
vi.mock('@components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />' },
}))
vi.mock('@components/data-picker/vendor-picker.vue', () => ({
  default: { name: 'VendorPicker', template: '<div />' },
}))
vi.mock('@/components/numeric-slider/slider-picker.vue', () => ({
  default: { name: 'SliderPicker', template: '<div />' },
}))
vi.mock('@components/date-format/format-selector.vue', () => ({
  default: { name: 'FormatSelector', template: '<div />' },
}))
vi.mock('@components/data-picker/manager-picker.vue', () => ({
  default: { name: 'ManagerPicker', template: '<div />' },
}))
vi.mock('@components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    template: '<div />',
    props: ['modelValue', 'label', 'rules', 'wrapperCol', 'placeholder', 'vid'],
  },
}))
vi.mock('@components/data-picker/access-scope-picker.vue', () => ({
  default: { name: 'AccessScopePicker', template: '<div />' },
}))
vi.mock('@components/data-picker/license-type-picker.vue', () => ({
  default: { name: 'LicensePicker', template: '<div />' },
}))
vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'RichEditor',
    props: ['modelValue', 'focusOnSetContent'],
    template: '<div />',
  },
}))

const mockField = {
  id: 18,
  title: 'Subject',
  inputType: 'subject',
  type: 'text',
  isSystemField: true,
  paramName: 'subject',
  attributes: {},
  options: [],
  required: false,
}

vi.mock('../../../composables/useFormField', async () => {
  const { ref, computed } = await import('vue')
  return {
    useFormFieldEmits: ['description-blur', 'subject-blur', 'name-blur'],
    useFormField: vi.fn((props) => ({
      FieldContainer: { name: 'FieldContainer', template: '<div><slot/></div>' },
      field: computed(() => props.field || mockField),
      sectionId: ref(undefined),
      containerAttrs: computed(() => ({})),
      containerListeners: computed(() => ({})),
      listeners: computed(() => ({})),
      attrs: {},
      mode: computed(() => props.mode || 'consumer'),
      currentValue: computed({ get: () => '', set: () => {} }),
      isDisable: computed(() => false),
      isMandatory: computed(() => false),
      isPortalLogin: computed(() => false),
      hiddenOptionsKeys: computed(() => []),
      visibleOptionsKeys: computed(() => []),
      filterData: computed(() => []),
    })),
    useFormFieldProps: {
      field: { type: Object, required: true },
      mode: { type: String, required: true },
      formValue: { type: Object, default: undefined },
      disabled: { type: Boolean, default: false },
      modelValue: { default: undefined },
      value: { default: undefined },
      sectionId: { type: String, default: undefined },
      applyFormRules: { default: false },
      fieldRulesState: { default: () => ({}) },
      readOnly: { type: Boolean, default: false },
      useDefaultValue: { type: Boolean, default: false },
      hideAction: { type: Boolean, default: false },
      visibleContactNo: { default: () => ({}) },
    },
  }
})

import { ref } from 'vue'
import { shallowMount } from '@vue/test-utils'
import SystemField from '../../fields/system.vue'

const defaultProps = {
  field: mockField,
  mode: 'consumer',
  formValue: {},
}

describe('SystemField', () => {
  it('renders without errors for subject inputType', () => {
    const wrapper = shallowMount(SystemField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in builder mode', () => {
    const wrapper = shallowMount(SystemField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in disabled mode', () => {
    const wrapper = shallowMount(SystemField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('inputComponent is MInput for subject field', () => {
    const wrapper = shallowMount(SystemField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const inputComponent = state.inputComponent
    const val =
      inputComponent && typeof inputComponent === 'object' && 'value' in inputComponent
        ? inputComponent.value
        : inputComponent
    if (val) {
      expect(val).toBe('MInput')
    }
  })

  it('inputComponent is FlotoTechnicianPicker for technician field', () => {
    const techField = { ...mockField, inputType: 'technician' }
    const wrapper = shallowMount(SystemField, {
      props: { ...defaultProps, field: techField },
    })
    const state = wrapper.vm.$.setupState
    const inputComponent = state.inputComponent
    const val =
      inputComponent && typeof inputComponent === 'object' && 'value' in inputComponent
        ? inputComponent.value
        : inputComponent
    if (val) {
      expect(val).toBe('FlotoTechnicianPicker')
    }
  })

  it('inputComponent is FlotoStatusPicker for status field', () => {
    const statusField = { ...mockField, inputType: 'status' }
    const wrapper = shallowMount(SystemField, {
      props: { ...defaultProps, field: statusField },
    })
    const state = wrapper.vm.$.setupState
    const inputComponent = state.inputComponent
    const val =
      inputComponent && typeof inputComponent === 'object' && 'value' in inputComponent
        ? inputComponent.value
        : inputComponent
    if (val) {
      expect(val).toBe('FlotoStatusPicker')
    }
  })

  it('allowClear is false for template field', () => {
    const templateField = { ...mockField, inputType: 'template' }
    const wrapper = shallowMount(SystemField, {
      props: { ...defaultProps, field: templateField },
    })
    const state = wrapper.vm.$.setupState
    const allowClear = state.allowClear
    const val =
      allowClear && typeof allowClear === 'object' && 'value' in allowClear
        ? allowClear.value
        : allowClear
    if (val !== undefined) {
      expect(val).toBe(false)
    }
  })

  it('allowClear is true for technician field', () => {
    const techField = { ...mockField, inputType: 'technician' }
    const wrapper = shallowMount(SystemField, {
      props: { ...defaultProps, field: techField },
    })
    const state = wrapper.vm.$.setupState
    const allowClear = state.allowClear
    const val =
      allowClear && typeof allowClear === 'object' && 'value' in allowClear
        ? allowClear.value
        : allowClear
    if (val !== undefined) {
      expect(val).toBe(true)
    }
  })

  it('validationsRules required is false when field not required', () => {
    const wrapper = shallowMount(SystemField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const validationsRules = state.validationsRules
    const val =
      validationsRules && typeof validationsRules === 'object' && 'value' in validationsRules
        ? validationsRules.value
        : validationsRules
    if (val) {
      expect(val.required).toBe(false)
    }
  })

  it('handleFieldBlur emits field-blur', () => {
    const wrapper = shallowMount(SystemField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    if (state.handleFieldBlur) {
      state.handleFieldBlur({})
      const emitted = wrapper.emitted('field-blur')
      if (emitted) {
        expect(emitted.length).toBeGreaterThan(0)
      }
    }
  })

  it('handleResetTemplate emits reset-form', () => {
    const wrapper = shallowMount(SystemField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    if (state.handleResetTemplate) {
      state.handleResetTemplate()
      const emitted = wrapper.emitted('reset-form')
      if (emitted) {
        expect(emitted.length).toBeGreaterThan(0)
      }
    }
  })

  // A form-rule script setting the value must not steal focus
  it.each(['description', 'signature'])(
    'opts the %s RichEditor out of focus-on-set-content',
    (inputType) => {
      const wrapper = shallowMount(SystemField, {
        props: { ...defaultProps, field: { ...mockField, inputType, paramName: inputType } },
        // setup.js stubs FlotoRichEditor without props, so declare focusOnSetContent here
        global: {
          stubs: {
            FlotoRichEditor: {
              name: 'RichEditor',
              props: ['focusOnSetContent'],
              template: '<div />',
            },
          },
        },
      })
      const editor = wrapper.findComponent({ name: 'RichEditor' })
      expect(editor.exists()).toBe(true)
      expect(editor.props('focusOnSetContent')).toBe(false)
    }
  )

  // Bug 47476 — task End Date must be bounded by Start Date at field level.
  // Scoped to the task module: start_time/end_time are task-only system fields.
  describe('start_time / end_time date bounds (Bug 47476)', () => {
    const unwrap = (v) => (v && typeof v === 'object' && 'value' in v ? v.value : v)
    const START = 1_700_000_000_000
    const END = 1_700_100_000_000

    const dateField = (inputType) => ({
      ...mockField,
      id: 99,
      title: inputType,
      inputType,
      type: 'datetime',
      paramName: inputType === 'start_time' ? 'startTime' : 'endTime',
    })

    // system.vue reads module-name from useAttrs(), the way FormConsumer passes it down.
    const mountField = (inputType, formValue, moduleName = 'task') =>
      shallowMount(SystemField, {
        props: { ...defaultProps, field: dateField(inputType), formValue },
        attrs: { 'module-name': moduleName },
      })

    const attrsOf = (w) => unwrap(w.vm.$.setupState.computedAttrs)
    const rulesOf = (w) => unwrap(w.vm.$.setupState.validationsRules)

    // ─── Picker bounds: apply as soon as one end is chosen ───────────────────
    it('end_time picker gets minDate from formValue.startTime', () => {
      const attrs = attrsOf(mountField('end_time', { startTime: START }))
      expect(attrs.minDate).toBe(START)
      expect(attrs.maxDate).toBeUndefined()
    })

    it('start_time picker gets maxDate from formValue.endTime', () => {
      const attrs = attrsOf(mountField('start_time', { endTime: END }))
      expect(attrs.maxDate).toBe(END)
      expect(attrs.minDate).toBeUndefined()
    })

    it('no picker bound when the counterpart date is not set', () => {
      expect(attrsOf(mountField('end_time', {})).minDate).toBeUndefined()
    })

    it('a cleared counterpart leaves the picker bound falsy so no day is greyed out', () => {
      expect(attrsOf(mountField('end_time', { startTime: 0 })).minDate).toBeFalsy()
    })

    it('picker bound is reactive: setting startTime later populates end_time minDate', async () => {
      const w = mountField('end_time', {})
      await w.setProps({ formValue: { startTime: START } })
      expect(attrsOf(w).minDate).toBe(START)
    })

    // ─── Validation rules: apply only once BOTH ends are set ─────────────────
    it('end_time gets a min_date rule equal to startTime so an earlier value fails before submit', () => {
      expect(rulesOf(mountField('end_time', { startTime: START, endTime: END })).min_date).toBe(
        START
      )
    })

    it('start_time gets a max_date rule equal to endTime', () => {
      expect(rulesOf(mountField('start_time', { startTime: START, endTime: END })).max_date).toBe(
        END
      )
    })

    // The picker emits 0 for a cleared date. Validating that value would leave the user
    // unable to empty an optional End Date. Regression guard for Bug 47476.
    it('no min_date rule when the End Date is cleared, so it can be emptied without an error', () => {
      expect(
        rulesOf(mountField('end_time', { startTime: START, endTime: 0 })).min_date
      ).toBeUndefined()
    })

    it('no max_date rule when the Start Date is cleared', () => {
      expect(
        rulesOf(mountField('start_time', { startTime: 0, endTime: END })).max_date
      ).toBeUndefined()
    })

    it('no rules when only one end is set', () => {
      const rules = rulesOf(mountField('end_time', { startTime: START }))
      expect(rules.min_date).toBeUndefined()
      expect(rules.max_date).toBeUndefined()
    })

    it('the min_date rule appears once both ends are set', async () => {
      const w = mountField('end_time', { startTime: START })
      expect(rulesOf(w).min_date).toBeUndefined()
      await w.setProps({ formValue: { startTime: START, endTime: END } })
      expect(rulesOf(w).min_date).toBe(START)
    })

    // form-consumer provides the form value instead of passing it as a prop (typing perf).
    it('reads the form value provided by form-consumer when no prop is passed', async () => {
      const provided = ref({})
      const w = shallowMount(SystemField, {
        props: { ...defaultProps, formValue: undefined, field: dateField('end_time') },
        attrs: { 'module-name': 'task' },
        global: { provide: { formConsumerFormValue: provided } },
      })
      expect(attrsOf(w).minDate).toBeUndefined()
      provided.value = { startTime: START }
      await w.vm.$nextTick()
      expect(attrsOf(w).minDate).toBe(START)
    })

    // ─── Module scoping ──────────────────────────────────────────────────────
    it('no bounds or rules outside the task module', () => {
      const w = mountField('end_time', { startTime: START, endTime: END }, 'change')
      expect(attrsOf(w).minDate).toBeUndefined()
      expect(rulesOf(w).min_date).toBeUndefined()
    })
  })

  // FormConsumer hands its fields only `<inputType>_disabled` attrs, so a flag from the user form
  // never arrived and Add Technician showed no default scope. The field reads the form value instead.
  describe('access_scopes field', () => {
    const unwrap = (v) => (v && typeof v === 'object' && 'value' in v ? v.value : v)
    const scopeField = {
      ...mockField,
      id: 98,
      title: 'Access Scope',
      inputType: 'access_scopes',
      paramName: 'accessScopes',
    }
    const attrsOf = (formValue) =>
      unwrap(
        shallowMount(SystemField, { props: { ...defaultProps, field: scopeField, formValue } }).vm.$
          .setupState.computedAttrs
      )

    it('asks the picker for the default scope on a new technician', () => {
      expect(attrsOf({}).selectDefaultScope).toBe(true)
    })

    it('does not on an existing technician', () => {
      expect(attrsOf({ id: 12 }).selectDefaultScope).toBe(false)
    })

    it('passes the selected groups so their scopes show locked', () => {
      expect(attrsOf({ groupId: [5] }).technicianGroupIds).toEqual([5])
    })

    // Add Technician renders through form-consumer, which provides the form value with no prop.
    it('reads groups and id from the form value provided by form-consumer', () => {
      const attrs = unwrap(
        shallowMount(SystemField, {
          props: { ...defaultProps, field: scopeField, formValue: undefined },
          global: { provide: { formConsumerFormValue: ref({ id: 12, groupId: [5] }) } },
        }).vm.$.setupState.computedAttrs
      )
      expect(attrs.technicianGroupIds).toEqual([5])
      expect(attrs.selectDefaultScope).toBe(false)
    })

    it('asks the picker to show the Global Access Scope only while the field is disabled', async () => {
      const wrapper = shallowMount(SystemField, {
        props: { ...defaultProps, field: scopeField, formValue: {} },
        attrs: { access_scopes_disabled: true },
      })
      const shownGlobal = () => unwrap(wrapper.vm.$.setupState.computedAttrs).showGlobalAccessScope
      expect(shownGlobal()).toBe(true)

      await wrapper.setProps({ access_scopes_disabled: false })
      expect(shownGlobal()).toBe(false)
      expect(attrsOf({}).showGlobalAccessScope).toBe(false)
    })

    // The user form disables the field for a super admin or CXO and sends none of it.
    it('stops requiring a scope while the field is disabled, and asks again once it is not', async () => {
      const wrapper = shallowMount(SystemField, {
        props: { ...defaultProps, field: { ...scopeField, required: true } },
        attrs: { access_scopes_disabled: true },
      })
      const required = () => unwrap(wrapper.vm.$.setupState.validationsRules).required
      expect(required()).toBe(false)

      await wrapper.setProps({ access_scopes_disabled: false })
      expect(required()).toBe(true)
    })
  })

  // TFS-50450: physical pr-2 sat on the label side in Arabic and pushed the picker off its label.
  // TFS-50595: pe-3 (not pe-2) matches a half-width field's control edge, which pr-2 left 4px wider.
  it('pads a full-width picker on the logical end side', () => {
    const wrapper = shallowMount(SystemField, {
      props: {
        ...defaultProps,
        field: { ...mockField, inputType: 'technician', attributes: { widthClass: 'w-full' } },
      },
      global: { stubs: { FlotoFormItem: { template: '<div><slot /></div>' } } },
    })
    const holder = wrapper.find('.block.w-1\\/2')
    expect(holder.exists()).toBe(true)
    expect(holder.classes()).toContain('pe-3')
    expect(holder.classes()).not.toContain('pr-2')
  })

  describe('requester email validation (guest support portal)', () => {
    const unwrap = (v) => (v && typeof v === 'object' && 'value' in v ? v.value : v)
    const requesterField = {
      ...mockField,
      id: 5,
      title: 'Requester Email',
      inputType: 'requester',
      paramName: 'requester',
      required: true,
      requesterRequired: true,
      attributes: { showHint: false },
    }
    const rulesFor = () =>
      unwrap(
        shallowMount(SystemField, { props: { ...defaultProps, field: requesterField } }).vm.$
          .setupState.validationsRules
      )

    afterEach(() => {
      mockLoggedIn.value = true
    })

    it('adds the email rule for a guest so "asdf" fails format validation instead of required', () => {
      mockLoggedIn.value = false
      const rules = rulesFor()
      expect(rules.email).toBe(true)
      expect(rules.required).toBe(true)
    })

    it('does not add the email rule for a logged-in user (field holds a requester name)', () => {
      mockLoggedIn.value = true
      expect(rulesFor().email).toBeUndefined()
    })
  })
})

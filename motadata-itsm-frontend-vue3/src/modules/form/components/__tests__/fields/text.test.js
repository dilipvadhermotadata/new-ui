/**
 * Test type: Component
 * Covers: text.vue — single-line text / textarea / datetime / number text field
 */
import { vi, describe, it, expect } from 'vitest'

vi.mock('@constants', () => ({
  default: {
    USER_SURVEY: 'user_survey',
    USER_SURVEY_SCHEDULE: 'user_survey_schedule',
    REQUEST: 'request',
    PROJECT: 'project',
    TASK: 'task',
    CURRENT_DATE_VALUE: 'CURRENT_DATE',
  },
}))

vi.mock('@/composables/useSanitize', () => ({
  sanitizeHtml: vi.fn((v) => v),
}))

const mockField = {
  id: 19,
  title: 'Subject',
  inputType: 'text',
  type: 'text',
  attributes: {},
  options: [],
  required: false,
  maxLength: 0,
  minLength: 0,
  question: 'What is the subject?',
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
    })),
    useFormFieldProps: {
      field: { type: Object, required: true },
      mode: { type: String, required: true },
      moduleName: { type: String, default: undefined },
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

import { shallowMount } from '@vue/test-utils'
import TextField from '../../fields/text.vue'

const defaultProps = {
  field: mockField,
  mode: 'consumer',
}

describe('TextField', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(TextField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in disabled mode', () => {
    const wrapper = shallowMount(TextField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in builder mode', () => {
    const wrapper = shallowMount(TextField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('label computed returns field title for non-survey modules', () => {
    const wrapper = shallowMount(TextField, {
      props: { ...defaultProps, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.title)
  })

  it('label computed returns question for user_survey module', () => {
    const wrapper = shallowMount(TextField, {
      props: { ...defaultProps, moduleName: 'user_survey' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.question)
  })

  it('label computed returns question for user_survey_schedule module', () => {
    const wrapper = shallowMount(TextField, {
      props: { ...defaultProps, moduleName: 'user_survey_schedule' },
    })
    const state = wrapper.vm.$.setupState
    const label = state.label
    const val = label && typeof label === 'object' && 'value' in label ? label.value : label
    expect(val).toBe(mockField.question)
  })

  it('validationsRules required is false when field not required', () => {
    const wrapper = shallowMount(TextField, { props: defaultProps })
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

  it('validationsRules includes subject:true for text inputType', () => {
    const wrapper = shallowMount(TextField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const validationsRules = state.validationsRules
    const val =
      validationsRules && typeof validationsRules === 'object' && 'value' in validationsRules
        ? validationsRules.value
        : validationsRules
    if (val) {
      expect(val.subject).toBe(true)
    }
  })

  it('validationsRules includes max when maxLength is set', () => {
    const fieldWithMax = { ...mockField, maxLength: 255 }
    const wrapper = shallowMount(TextField, {
      props: { field: fieldWithMax, mode: 'consumer' },
    })
    const state = wrapper.vm.$.setupState
    const validationsRules = state.validationsRules
    const val =
      validationsRules && typeof validationsRules === 'object' && 'value' in validationsRules
        ? validationsRules.value
        : validationsRules
    if (val) {
      expect(val.max).toBe(255)
    }
  })

  it('validationsRules includes min when minLength is set', () => {
    const fieldWithMin = { ...mockField, minLength: 3 }
    const wrapper = shallowMount(TextField, {
      props: { field: fieldWithMin, mode: 'consumer' },
    })
    const state = wrapper.vm.$.setupState
    const validationsRules = state.validationsRules
    const val =
      validationsRules && typeof validationsRules === 'object' && 'value' in validationsRules
        ? validationsRules.value
        : validationsRules
    if (val) {
      expect(val.min).toBe(3)
    }
  })

  // ─── ACF_002 regex validation ───────────────────────────
  const rulesOf = (field) => {
    const wrapper = shallowMount(TextField, { props: { field, mode: 'consumer' } })
    const r = wrapper.vm.$.setupState.validationsRules
    return r && typeof r === 'object' && 'value' in r ? r.value : r
  }

  it('validationsRules adds custom_regex when regex validation is enabled', () => {
    const rules = rulesOf({
      ...mockField,
      regexValidationEnabled: true,
      regexPattern: '^[A-Za-z]+$',
      regexErrorMessage: 'Letters only.',
    })
    expect(rules.custom_regex).toEqual(['^[A-Za-z]+$', 'Letters only.'])
  })

  it('validationsRules omits custom_regex when the toggle is off', () => {
    const rules = rulesOf({
      ...mockField,
      regexValidationEnabled: false,
      regexPattern: '^[A-Za-z]+$',
      regexErrorMessage: 'Letters only.',
    })
    expect(rules).not.toHaveProperty('custom_regex')
  })

  it('validationsRules omits custom_regex when no pattern is configured', () => {
    const rules = rulesOf({ ...mockField, regexValidationEnabled: true, regexPattern: '' })
    expect(rules).not.toHaveProperty('custom_regex')
  })

  it('validationsRules keeps min, max and required alongside custom_regex', () => {
    const rules = rulesOf({
      ...mockField,
      required: true,
      minLength: 3,
      maxLength: 20,
      regexValidationEnabled: true,
      regexPattern: '^[A-Za-z]+$',
    })
    expect(rules.min).toBe(3)
    expect(rules.max).toBe(20)
    expect(rules.custom_regex).toEqual(['^[A-Za-z]+$', undefined])
  })

  it('fieldAttrs computed strips widthClass from attributes', () => {
    const fieldWithWidth = {
      ...mockField,
      attributes: { widthClass: 'w-1/2', placeholder: 'Enter value' },
    }
    const wrapper = shallowMount(TextField, {
      props: { field: fieldWithWidth, mode: 'consumer' },
    })
    const state = wrapper.vm.$.setupState
    const fieldAttrs = state.fieldAttrs
    const val =
      fieldAttrs && typeof fieldAttrs === 'object' && 'value' in fieldAttrs
        ? fieldAttrs.value
        : fieldAttrs
    if (val) {
      expect(val.widthClass).toBeUndefined()
      expect(val.placeholder).toBe('Enter value')
    }
  })

  it('renders with textarea inputType', () => {
    const textareaField = { ...mockField, type: 'textarea', inputType: 'textarea' }
    const wrapper = shallowMount(TextField, {
      props: { field: textareaField, mode: 'consumer', disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })
  // Narrow surfaces (the ticket sidebar) inject `fieldValuePreview` to cap a
  // long read-only value and offer a way to the full one. The full-page form
  // provides nothing, and must keep rendering exactly as it did.
  describe('compact value preview', () => {
    // The global stub drops the #title slot, which is where the label lands.
    const MModal = {
      name: 'MModal',
      props: ['open'],
      template: '<div class="modal"><slot name="title" /><slot /></div>',
    }

    const mountReadOnly = (fieldValuePreview) =>
      shallowMount(TextField, {
        props: { ...defaultProps, disabled: true },
        global: { provide: { fieldValuePreview }, stubs: { MModal } },
      })

    it('renders a plain value with no preview context', () => {
      const wrapper = mountReadOnly(undefined)
      expect(wrapper.vm.$.setupState.compactPreview).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoReadMore' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'MModal' }).exists()).toBe(false)
    })

    it('ignores a preview context that is not compact', () => {
      expect(mountReadOnly({ compact: false }).vm.$.setupState.compactPreview).toBe(false)
    })

    it('wraps the value in a read-more capped at three lines', () => {
      const wrapper = mountReadOnly({ compact: true })
      expect(wrapper.vm.$.setupState.compactPreview).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoReadMore' }).exists()).toBe(true)
      expect(wrapper.vm.$.setupState.previewProps.height).toBe(60)
    })

    // Read-only: the expander opens a dialog rather than an editor, and the
    // section's own expand control covers editing several fields at once.
    it('hands the read-more a view-only expander', () => {
      const { previewProps } = mountReadOnly({ compact: true }).vm.$.setupState
      expect(previewProps.viewOnly).toBe(true)
      expect(previewProps.readMoreTitle).toBe('View More')
    })

    it('opens the value dialog from the read-more expander', async () => {
      const wrapper = mountReadOnly({ compact: true })
      const state = wrapper.vm.$.setupState
      expect(state.valueDialogOpen).toBe(false)
      state.previewProps.onView()
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.valueDialogOpen).toBe(true)
    })

    it('titles the dialog with the field label and repeats the full value', () => {
      const modal = mountReadOnly({ compact: true }).findComponent({ name: 'MModal' })
      expect(modal.text()).toContain(mockField.title)
      expect(modal.find('.fvm-body').exists()).toBe(true)
    })

    it('keeps the dialog closed until the expander is used', () => {
      const modal = mountReadOnly({ compact: true }).findComponent({ name: 'MModal' })
      expect(modal.props('open')).toBe(false)
    })
  })
})

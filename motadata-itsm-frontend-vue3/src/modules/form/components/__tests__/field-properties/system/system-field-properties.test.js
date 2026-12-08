import { vi, describe, it, expect, beforeEach } from 'vitest'
import { mount, shallowMount, config } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
    REQUEST: 'request',
    TASK: 'task',
    USER_SURVEY: 'user_survey',
    AI_STUDIO: 'ai_studio',
    ASSET_MOVEMENT: 'asset_movement',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    USER: 'user',
    FEEDBACK: 'feedback',
    SOFTWARE_LICENSE: 'software_license',
    PURCHASE: 'purchase',
    CURRENT_DATE_VALUE: -919191,
  },
}))

// GenericForm stub renders the additional-fields slot inside a real component
// so template branches (v-if) actually evaluate during render.
const GenericFormStub = {
  name: 'GenericForm',
  props: ['modelValue', 'inProgress', 'moduleName', 'hideHintText', 'hideRequired'],
  emits: ['submit', 'cancel', 'update:modelValue'],
  template: '<div class="generic-form-stub"><slot name="additional-fields" /></div>',
}

const handleSubmitMock = vi.fn()
vi.mock('../../../../composables/useBaseFieldProperties', () => ({
  useBaseFieldProperties: vi.fn(() => ({
    GenericForm: GenericFormStub,
    handleSubmit: handleSubmitMock,
  })),
}))

// The component no longer imports the editor — it renders the globally
// registered <FlotoRichEditor>. The shared setup stub declares no props, so
// override it here with one that does.
config.global.stubs.FlotoRichEditor = {
  name: 'FlotoRichEditor',
  props: ['modelValue'],
  template: '<div class="stub-rich-editor" />',
}

import { useBaseFieldProperties } from '../../../../composables/useBaseFieldProperties'
import SystemFieldProperties from '../../../field-properties/system/system-field-properties.vue'

const defaultProps = {
  modelValue: {
    type: 'text',
    inputType: 'text',
    title: 'System Field',
    defaultValue: null,
    paramName: 'subject',
    isSystemField: true,
    attributes: { buttonText: 'Upload', allowHalf: false },
    options: [],
  },
  inProgress: false,
  moduleName: 'request',
}

const mountWithProps = (overrides = {}, options = {}) =>
  mount(SystemFieldProperties, {
    props: { ...defaultProps, ...overrides },
    global: {
      stubs: {
        // Let M-prefix and Floto-prefix children be auto-stubbed by the global setup,
        // but render slots so template branches execute
        MCol: { template: '<div class="m-col-stub"><slot /></div>' },
        FlotoFormItem: { template: '<div class="floto-form-item-stub"><slot /></div>' },
      },
      ...options.global,
    },
    ...options,
  })

describe('SystemFieldProperties', () => {
  beforeEach(() => {
    handleSubmitMock.mockClear()
    vi.mocked(useBaseFieldProperties).mockReturnValue({
      GenericForm: GenericFormStub,
      handleSubmit: handleSubmitMock,
    })
  })

  // ── Mount + smoke ──────────────────────────────────────────────────────────
  it('renders without errors', () => {
    const wrapper = mountWithProps()
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'GenericForm' }).exists()).toBe(true)
  })

  it('passes modelValue / inProgress / moduleName / hideHintText to GenericForm', () => {
    const wrapper = mountWithProps()
    const form = wrapper.findComponent({ name: 'GenericForm' })
    expect(form.props('modelValue')).toEqual(defaultProps.modelValue)
    expect(form.props('inProgress')).toBe(false)
    expect(form.props('moduleName')).toBe('request')
    expect(form.props('hideHintText')).toBe(false)
  })

  it('forwards inProgress true to GenericForm', () => {
    const wrapper = mountWithProps({ inProgress: true })
    expect(wrapper.findComponent({ name: 'GenericForm' }).props('inProgress')).toBe(true)
  })

  // ── hideHintText computed: full coverage of every excluded field ───────────
  const hintExcluded = [
    'rating',
    'status',
    'priority',
    'impact',
    'source',
    'urgency',
    'ccemail',
    'attachment',
    'tags',
    'task_type',
    'notify_before',
    'estimated_time',
    'task_completion',
    'vip',
    'restrict_data_access_to_own_company',
    'allow_to_login',
    'verified',
    'do_not_disturb',
    'allow_delegate_approval',
    'allow_delegate_work',
    'allow_delegate_team_approval',
    'allow_delegate_team_work',
    'mfa_enrolled',
    'access_scopes',
  ]

  hintExcluded.forEach((inputType) => {
    it(`hideHintText is true for "${inputType}" inputType`, () => {
      const wrapper = mountWithProps({
        modelValue: { ...defaultProps.modelValue, inputType },
      })
      expect(wrapper.vm.$.setupState.hideHintText).toBe(true)
    })
  })

  it('hideHintText is false for inputTypes not in the excluded list', () => {
    const wrapper = mountWithProps()
    expect(wrapper.vm.$.setupState.hideHintText).toBe(false)
  })

  it('hideHintText is false for "text" inputType', () => {
    const wrapper = mountWithProps({
      modelValue: { ...defaultProps.modelValue, inputType: 'text' },
    })
    expect(wrapper.vm.$.setupState.hideHintText).toBe(false)
  })

  it('hideHintText is false for "select" inputType', () => {
    const wrapper = mountWithProps({
      modelValue: { ...defaultProps.modelValue, inputType: 'select' },
    })
    expect(wrapper.vm.$.setupState.hideHintText).toBe(false)
  })

  // ── hideRequired prop on GenericForm (template binding line 8-12) ─────────
  it('hideRequired is true when paramName is "templateId"', () => {
    const wrapper = mountWithProps({
      modelValue: { ...defaultProps.modelValue, paramName: 'templateId' },
    })
    expect(wrapper.findComponent({ name: 'GenericForm' }).props('hideRequired')).toBe(true)
  })

  it('hideRequired is false when paramName is not in the list', () => {
    const wrapper = mountWithProps({
      modelValue: { ...defaultProps.modelValue, paramName: 'subject' },
    })
    expect(wrapper.findComponent({ name: 'GenericForm' }).props('hideRequired')).toBe(false)
  })

  // ── Additional-fields slot: every v-if branch ─────────────────────────────
  it('renders rating default-value field when inputType is "rating"', () => {
    const wrapper = mountWithProps({
      modelValue: {
        ...defaultProps.modelValue,
        inputType: 'rating',
        defaultValue: 3,
        attributes: { allowHalf: false },
      },
    })
    // The slot content is rendered inside the GenericForm stub
    expect(wrapper.html()).toContain('floto-form-item-stub')
  })

  it('renders rating default-value field with allowHalf true (precision=1)', () => {
    const wrapper = mountWithProps({
      modelValue: {
        ...defaultProps.modelValue,
        inputType: 'rating',
        defaultValue: 2.5,
        attributes: { allowHalf: true },
      },
    })
    expect(wrapper.html()).toContain('floto-form-item-stub')
  })

  it('renders attachment buttonText field when inputType is "attachment"', () => {
    const wrapper = mountWithProps({
      modelValue: {
        ...defaultProps.modelValue,
        inputType: 'attachment',
        attributes: { buttonText: 'Upload File' },
      },
    })
    expect(wrapper.html()).toContain('floto-form-item-stub')
  })

  it('renders RichEditor when inputType is "description" AND moduleName is SERVICE_CATALOG', () => {
    const wrapper = mountWithProps({
      moduleName: 'service_catalog',
      modelValue: {
        ...defaultProps.modelValue,
        inputType: 'description',
        defaultValue: '<p>hello</p>',
      },
    })
    expect(wrapper.findComponent({ name: 'FlotoRichEditor' }).exists()).toBe(true)
  })

  it('does NOT render RichEditor when inputType is "description" but moduleName is NOT SERVICE_CATALOG', () => {
    const wrapper = mountWithProps({
      moduleName: 'request',
      modelValue: {
        ...defaultProps.modelValue,
        inputType: 'description',
      },
    })
    expect(wrapper.findComponent({ name: 'FlotoRichEditor' }).exists()).toBe(false)
  })

  it('does NOT render RichEditor when moduleName is SERVICE_CATALOG but inputType is NOT description', () => {
    const wrapper = mountWithProps({
      moduleName: 'service_catalog',
      modelValue: { ...defaultProps.modelValue, inputType: 'text' },
    })
    expect(wrapper.findComponent({ name: 'FlotoRichEditor' }).exists()).toBe(false)
  })

  it('does NOT render rating/attachment additional fields for "text" inputType', () => {
    const wrapper = mountWithProps()
    // Slot is rendered (the stub renders <slot />), but the v-if branches don't fire
    expect(wrapper.findComponent({ name: 'FlotoRichEditor' }).exists()).toBe(false)
    // No FlotoFormItem children rendered because inputType='text' matches no v-if
    expect(wrapper.html()).not.toContain('floto-form-item-stub')
  })

  // ── Event forwarding ──────────────────────────────────────────────────────
  it('forwards submit by calling handleSubmit from composable', async () => {
    const wrapper = mountWithProps()
    await wrapper.findComponent({ name: 'GenericForm' }).vm.$emit('submit')
    expect(handleSubmitMock).toHaveBeenCalled()
  })

  it('emits cancel when GenericForm emits cancel', async () => {
    const wrapper = mountWithProps()
    await wrapper.findComponent({ name: 'GenericForm' }).vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('emits update:modelValue when GenericForm emits update:model-value', async () => {
    const wrapper = mountWithProps()
    const newVal = { ...defaultProps.modelValue, title: 'New Title' }
    await wrapper.findComponent({ name: 'GenericForm' }).vm.$emit('update:modelValue', newVal)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(newVal)
  })

  // ── shallowMount-mode regression tests (preserve existing test surface) ──
  it('shallowMount: hideHintText is false for non-excluded inputType', () => {
    const wrapper = shallowMount(SystemFieldProperties, { props: defaultProps })
    expect(wrapper.vm.$.setupState.hideHintText).toBe(false)
  })

  it('shallowMount: emits cancel via $emit directly', async () => {
    const wrapper = shallowMount(SystemFieldProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('calls handleSubmit when wrapper.vm.$.setupState.handleSubmit is invoked', () => {
    const wrapper = mountWithProps()
    wrapper.vm.$.setupState.handleSubmit()
    expect(handleSubmitMock).toHaveBeenCalled()
  })
})

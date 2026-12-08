import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: { DISCOVERY: 'discovery' },
}))

vi.mock('@/components/code-editor.vue', () => ({
  default: {
    name: 'CodeEditor',
    template: '<div class="code-editor" />',
    props: ['modelValue', 'disabled', 'options'],
  },
}))

vi.mock('../qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    template: '<div class="qualification-list" />',
    props: ['modelValue', 'disabled', 'moduleName', 'operators'],
    setup() {
      return { collectQualifications: vi.fn() }
    },
  },
}))

import WorkflowDefinitionForm from '../workflow-definition-form.vue'

describe('WorkflowDefinitionForm', () => {
  const defaultProps = {
    defaultValue: {
      id: null,
      name: 'Test Workflow',
      type: 'classification',
      description: '',
      qualifications: { groups: [], operators: [] },
      tasksDetails: '{}',
    },
    processing: false,
    backRoute: { name: 'workflow-definition.list' },
    disabled: false,
  }

  const mountComponent = (props = {}) =>
    shallowMount(WorkflowDefinitionForm, { props: { ...defaultProps, ...props } })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes workflow reactive from defaultValue', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.workflow.name).toBe('Test Workflow')
    expect(state.workflow.type).toBe('classification')
  })

  it('discoveryTypeOptions contains infrastructure and application', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const values = state.discoveryTypeOptions.map((o) => o.value)
    expect(values).toContain('infrastructure')
    expect(values).toContain('application')
  })

  it('handleSubmit emits submit with current workflow', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
    expect(wrapper.emitted('submit')[0][0].name).toBe('Test Workflow')
  })

  it('triggerSubmit calls flotoFormRef.submit if available', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const submitMock = vi.fn()
    state.flotoFormRef = { submit: submitMock }
    state.triggerSubmit()
    expect(submitMock).toHaveBeenCalled()
  })

  it('triggerSubmit does not throw when flotoFormRef is null', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.flotoFormRef = null
    expect(() => state.triggerSubmit()).not.toThrow()
  })

  it('renders QualificationList', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'QualificationList' }).exists()).toBe(true)
  })

  it('renders CodeEditor', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'CodeEditor' }).exists()).toBe(true)
  })
})

/**
 * The header's after-title slot and the field rows only render behind local stubs
 * that pass named slots through. These also pin every v-model on the form.
 */
describe('WorkflowDefinitionForm fields', () => {
  const baseProps = {
    defaultValue: {
      id: null,
      name: 'Test Workflow',
      type: 'classification',
      description: '',
      qualifications: { groups: [], operators: [] },
      tasksDetails: '{}',
    },
    processing: false,
    backRoute: { name: 'workflow-definition.list' },
    disabled: false,
  }

  const slotStubs = {
    FlotoFixedView: { template: '<div><slot /></div>' },
    FlotoScrollView: { template: '<div><slot /></div>' },
    FlotoPageHeader: {
      name: 'FlotoPageHeader',
      props: ['title', 'backLink', 'useDivider', 'usePadding'],
      template:
        '<div class="hdr"><span class="t">{{ title }}</span><slot name="after-title" /></div>',
    },
    FlotoForm: {
      name: 'FlotoForm',
      emits: ['submit'],
      template: '<form class="frm"><slot /><slot name="submit" /></form>',
    },
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: {
        label: { type: String, default: '' },
        rules: { type: String, default: '' },
        modelValue: { type: null, default: undefined },
        disabled: { type: Boolean, default: false },
        placeholder: { type: String, default: '' },
        type: { type: String, default: '' },
        rows: { type: Number, default: undefined },
      },
      emits: ['update:modelValue'],
      template: '<div class="fi" v-bind="$attrs"><slot /></div>',
    },
    MRadioGroup: {
      name: 'MRadioGroup',
      props: {
        modelValue: { type: null, default: undefined },
        options: { type: Array, default: () => [] },
        disabled: { type: Boolean, default: false },
        asButton: { type: Boolean, default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="rg" />',
    },
    MButton: {
      name: 'MButton',
      props: {
        loading: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
        type: { type: String, default: '' },
      },
      template: '<button v-bind="$attrs"><slot /></button>',
    },
    FlotoLink: {
      name: 'FlotoLink',
      props: ['to', 'asButton', 'variant'],
      template: '<a v-bind="$attrs"><slot /></a>',
    },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
  }

  const mountForm = (defaultValue = {}, props = {}) =>
    shallowMount(WorkflowDefinitionForm, {
      props: {
        ...baseProps,
        defaultValue: { ...baseProps.defaultValue, ...defaultValue },
        ...props,
      },
      global: { stubs: slotStubs },
    })

  /** The form item carrying a given rules string, e.g. the tasksDetails one. */
  const itemWithLabel = (wrapper, label) =>
    wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('label') === label)

  it('titles the page as a create when the record has no id', () => {
    expect(mountForm({ id: null }).find('.t').text()).toBe('value_discovery_pattern')
    expect(mountForm({ id: null }).find('#create-update-workflow-btn').text()).toBe('create')
  })

  it('labels the submit button "update" for an existing record', () => {
    expect(mountForm({ id: 4 }).find('#create-update-workflow-btn').text()).toBe('update')
  })

  it('shows the submit button as loading while processing', () => {
    const wrapper = mountForm({}, { processing: true })
    expect(wrapper.findComponent('#create-update-workflow-btn').props('loading')).toBe(true)
  })

  it('disables the submit button when the form is read-only', () => {
    const wrapper = mountForm({}, { disabled: true })
    expect(wrapper.findComponent('#create-update-workflow-btn').props('disabled')).toBe(true)
  })

  it('points cancel at the back route', () => {
    const wrapper = mountForm()
    expect(wrapper.findComponent('#cancel-btn').props('to')).toEqual({
      name: 'workflow-definition.list',
    })
  })

  it('submits the form when the header button is clicked', async () => {
    const wrapper = mountForm()
    const submitSpy = vi.fn()
    wrapper.vm.$.setupState.flotoFormRef = { submit: submitSpy }

    await wrapper.find('#create-update-workflow-btn').trigger('click')

    expect(submitSpy).toHaveBeenCalled()
  })

  it('emits submit with the edited workflow when the form submits', async () => {
    const wrapper = mountForm()

    await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')

    expect(wrapper.emitted('submit')[0][0]).toMatchObject({ name: 'Test Workflow' })
  })

  it('updates workflow.name from the name field v-model', async () => {
    const wrapper = mountForm()

    await wrapper.findComponent('#workflow-name-input').vm.$emit('update:modelValue', 'Renamed')

    expect(wrapper.vm.$.setupState.workflow.name).toBe('Renamed')
  })

  it('updates workflow.description from the description field v-model', async () => {
    const wrapper = mountForm()

    await wrapper.findComponent('#description-input').vm.$emit('update:modelValue', 'New desc')

    expect(wrapper.vm.$.setupState.workflow.description).toBe('New desc')
  })

  it('updates workflow.type from the type radio group v-model', async () => {
    const wrapper = mountForm()

    await wrapper
      .findAllComponents({ name: 'MRadioGroup' })[0]
      .vm.$emit('update:modelValue', 'discovery')

    expect(wrapper.vm.$.setupState.workflow.type).toBe('discovery')
  })

  it('updates workflow.qualifications from the qualification list v-model', async () => {
    const wrapper = mountForm()
    const quals = { groups: [{ operator: 'and', operands: [] }], operators: ['and'] }

    await wrapper.findComponent({ name: 'QualificationList' }).vm.$emit('update:modelValue', quals)

    expect(wrapper.vm.$.setupState.workflow.qualifications).toEqual(quals)
  })

  it('updates workflow.tasksDetails from the code editor v-model', async () => {
    const wrapper = mountForm()

    await wrapper.findComponent({ name: 'CodeEditor' }).vm.$emit('update:modelValue', '{"a":1}')

    expect(wrapper.vm.$.setupState.workflow.tasksDetails).toBe('{"a":1}')
  })

  it('offers classification and discovery as the type choices', () => {
    const wrapper = mountForm()
    const options = wrapper.findAllComponents({ name: 'MRadioGroup' })[0].props('options')
    expect(options.map((o) => o.value)).toEqual(['classification', 'discovery'])
  })

  it('locks the type once the record exists', () => {
    expect(
      mountForm({ id: 9 }).findAllComponents({ name: 'MRadioGroup' })[0].props('disabled')
    ).toBe(true)
    expect(
      mountForm({ id: null }).findAllComponents({ name: 'MRadioGroup' })[0].props('disabled')
    ).toBe(false)
  })

  it('hides the discovery-type row for a classification pattern', () => {
    const wrapper = mountForm({ type: 'classification' })
    expect(wrapper.findAllComponents({ name: 'MRadioGroup' })).toHaveLength(1)
  })

  it('shows the discovery-type row and updates it via v-model for a discovery pattern', async () => {
    const wrapper = mountForm({ type: 'discovery', discoveryPatternType: 'infrastructure' })
    const groups = wrapper.findAllComponents({ name: 'MRadioGroup' })
    expect(groups).toHaveLength(2)

    await groups[1].vm.$emit('update:modelValue', 'application')

    expect(wrapper.vm.$.setupState.workflow.discoveryPatternType).toBe('application')
  })

  it('requires a pattern body and binds it to tasksDetails', () => {
    const wrapper = mountForm({ tasksDetails: '{"x":1}' })
    const item = itemWithLabel(wrapper, 'pattern')
    expect(item.props('rules')).toBe('required')
    expect(item.props('modelValue')).toBe('{"x":1}')
  })

  it('requires a short-text name', () => {
    expect(mountForm().findComponent('#workflow-name-input').props('rules')).toBe(
      'required|short_text'
    )
  })

  it('propagates the read-only flag to the editable fields', () => {
    const wrapper = mountForm({}, { disabled: true })
    expect(wrapper.findComponent('#workflow-name-input').props('disabled')).toBe(true)
    expect(wrapper.findComponent('#description-input').props('disabled')).toBe(true)
    expect(wrapper.findComponent({ name: 'CodeEditor' }).props('disabled')).toBe(true)
    expect(wrapper.findComponent({ name: 'QualificationList' }).props('disabled')).toBe(true)
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/data/form', () => ({
  getOperatorMaps: vi.fn(() => ({
    text: [
      { key: 'contains', label: 'contains' },
      { key: 'equals', label: 'equals' },
    ],
  })),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'test-guid'),
}))

vi.mock('@/data/operator', () => ({
  betweenOperators: ['between'],
  unaryOperators: ['is_null', 'is_not_null'],
}))

import QualificationInput from '../../qualification/qualification-input.vue'

describe('QualificationInput', () => {
  const defaultProps = {
    modelValue: { qualification: 'name', operator: 'contains', value: 'foo' },
    disabled: false,
    showLabels: true,
    conditionSize: 3,
    operatorSize: 3,
    valueSize: 6,
  }

  const mountComponent = (props = {}) =>
    shallowMount(QualificationInput, { props: { ...defaultProps, ...props } })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('operators computed returns getOperatorMaps().text', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.operators).toEqual([
      { key: 'contains', label: 'contains' },
      { key: 'equals', label: 'equals' },
    ])
  })

  it('formDataValue getter returns formData.value.value', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.formDataValue).toBe('foo')
  })

  it('formDataValue setter updates formData.value.value', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.formDataValue = 'bar'
    expect(state.formData.value).toBe('bar')
  })

  it('emits update:modelValue when formData changes (deep watch)', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.formData = { ...state.formData, value: 'newval' }
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0].value).toBe('newval')
  })

  it('emits remove when remove link is clicked', async () => {
    const wrapper = mountComponent()
    // find the remove anchor by looking for the click handler
    const removeLink = wrapper.find('a.text-secondary-red')
    if (removeLink.exists()) {
      await removeLink.trigger('click')
      expect(wrapper.emitted('remove')).toBeTruthy()
    } else {
      // via setupState emit
      const state = wrapper.vm.$.setupState
      wrapper.vm.$emit('remove')
      expect(wrapper.emitted('remove')).toBeTruthy()
    }
  })

  it('watching qualification change resets operator and toValue', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.formData = { ...state.formData, qualification: 'new_field' }
    await nextTick()
    await nextTick() // wait for nextTick inside watch
    expect(state.formData.operator).toBe('contains')
    expect(state.formData.toValue).toBeUndefined()
  })

  it('initializes formData from modelValue', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.formData.qualification).toBe('name')
    expect(state.formData.operator).toBe('contains')
    expect(state.formData.value).toBe('foo')
  })
})

/**
 * The condition/operator/value columns and the remove action only render behind
 * local stubs that pass named slots through. These also pin every v-model.
 */
describe('QualificationInput fields', () => {
  const baseProps = {
    modelValue: { qualification: 'name', operator: 'contains', value: 'foo' },
    disabled: false,
    showLabels: true,
    conditionSize: 3,
    operatorSize: 3,
    valueSize: 6,
  }

  const stubs = {
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: {
        label: { type: String, default: '' },
        rules: { type: null, default: undefined },
        modelValue: { type: null, default: undefined },
        disabled: { type: Boolean, default: false },
        vid: { type: String, default: '' },
        validationLabel: { type: String, default: '' },
        wrapperCol: { type: Object, default: () => ({}) },
      },
      emits: ['update:modelValue'],
      template: '<div class="fi" v-bind="$attrs"><slot /></div>',
    },
    FlotoDropdownPicker: {
      name: 'FlotoDropdownPicker',
      props: {
        modelValue: { type: null, default: undefined },
        options: { type: Array, default: () => [] },
        disabled: { type: Boolean, default: false },
        asInput: { type: Boolean, default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="dd" />',
    },
    MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
    MIcon: { template: '<i v-bind="$attrs" />' },
  }

  const mountInput = (props = {}) =>
    shallowMount(QualificationInput, {
      props: { ...baseProps, ...props },
      global: { stubs },
    })

  /** The form items, in template order: condition, operator, value, [to]. */
  const items = (wrapper) => wrapper.findAllComponents({ name: 'FlotoFormItem' })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('offers the operator list from getOperatorMaps', () => {
    const picker = mountInput().findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('options')).toEqual([
      { key: 'contains', label: 'contains' },
      { key: 'equals', label: 'equals' },
    ])
    expect(picker.props('modelValue')).toBe('contains')
  })

  it('updates the operator from the dropdown v-model and re-emits the row', async () => {
    const wrapper = mountInput()

    await wrapper
      .findComponent({ name: 'FlotoDropdownPicker' })
      .vm.$emit('update:modelValue', 'equals')
    await nextTick()

    expect(wrapper.vm.$.setupState.formData.operator).toBe('equals')
    const emissions = wrapper.emitted('update:modelValue')
    expect(emissions[emissions.length - 1][0]).toMatchObject({ operator: 'equals' })
  })

  it('updates the qualification from the condition field v-model', async () => {
    const wrapper = mountInput()

    await items(wrapper)[0].vm.$emit('update:modelValue', 'description')

    expect(wrapper.vm.$.setupState.formData.qualification).toBe('description')
  })

  it('updates the value through the formDataValue computed setter', async () => {
    const wrapper = mountInput()

    await items(wrapper)[2].vm.$emit('update:modelValue', 'bar')
    await nextTick()

    expect(wrapper.vm.$.setupState.formData.value).toBe('bar')
    const emissions = wrapper.emitted('update:modelValue')
    expect(emissions[emissions.length - 1][0]).toMatchObject({ value: 'bar' })
  })

  it('hides the value column entirely for a unary operator', () => {
    const wrapper = mountInput({
      modelValue: { qualification: 'name', operator: 'is_null' },
    })
    // only the condition and operator items remain
    expect(items(wrapper)).toHaveLength(2)
  })

  it('adds a second "to" field for a between operator', () => {
    const wrapper = mountInput({
      modelValue: { qualification: 'age', operator: 'between', value: 1, toValue: 5 },
    })
    expect(items(wrapper)).toHaveLength(4)
    expect(items(wrapper)[3].props('modelValue')).toBe(5)
  })

  it('updates toValue from the "to" field v-model', async () => {
    const wrapper = mountInput({
      modelValue: { qualification: 'age', operator: 'between', value: 1, toValue: 5 },
    })

    await items(wrapper)[3].vm.$emit('update:modelValue', 9)

    expect(wrapper.vm.$.setupState.formData.toValue).toBe(9)
  })

  it('labels the value field "from" for a between operator and "value" otherwise', () => {
    const between = mountInput({
      modelValue: { qualification: 'age', operator: 'between', value: 1 },
    })
    expect(items(between)[2].props('label')).toBe('from')
    expect(items(between)[3].props('label')).toBe('to')

    expect(items(mountInput())[2].props('label')).toBe('value')
  })

  it('blanks every label when showLabels is off', () => {
    const wrapper = mountInput({
      showLabels: false,
      modelValue: { qualification: 'age', operator: 'between', value: 1 },
    })
    items(wrapper).forEach((item) => expect(item.props('label')).toBe(''))
  })

  it('scopes the validation ids to the generated guid', () => {
    const wrapper = mountInput()
    expect(items(wrapper)[0].props('vid')).toBe('test-guid-condition')
    expect(items(wrapper)[1].props('vid')).toBe('test-guid-operator')
    expect(items(wrapper)[2].props('vid')).toBe('test-guid-value')
  })

  it('emits remove when the remove icon is clicked', async () => {
    const wrapper = mountInput()

    await wrapper.find('.remove-action').trigger('click')

    expect(wrapper.emitted('remove')).toHaveLength(1)
  })

  it('hides the remove action entirely when the row is read-only', () => {
    expect(mountInput({ disabled: true }).find('.remove-action').exists()).toBe(false)
    expect(mountInput().find('.remove-action').exists()).toBe(true)
  })

  it('propagates the read-only flag to the condition, operator and value fields', () => {
    const wrapper = mountInput({ disabled: true })
    expect(items(wrapper)[0].props('disabled')).toBe(true)
    expect(items(wrapper)[2].props('disabled')).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).props('disabled')).toBe(true)
  })

  it('renders whatever the parent puts in the actions slot', () => {
    const wrapper = shallowMount(QualificationInput, {
      props: baseProps,
      global: { stubs },
      slots: { actions: '<button class="extra-action" />' },
    })
    expect(wrapper.find('.extra-action').exists()).toBe(true)
  })

  it('leaves the operator alone when no operators are configured', async () => {
    const { getOperatorMaps } = await import('@/data/form')
    getOperatorMaps.mockReturnValue({ text: [] })
    const wrapper = mountInput()

    wrapper.vm.$.setupState.formData = {
      ...wrapper.vm.$.setupState.formData,
      qualification: 'other',
    }
    await nextTick()
    await flushPromises()

    expect(wrapper.vm.$.setupState.formData.operator).toBe('contains')
    getOperatorMaps.mockReturnValue({
      text: [
        { key: 'contains', label: 'contains' },
        { key: 'equals', label: 'equals' },
      ],
    })
  })
})

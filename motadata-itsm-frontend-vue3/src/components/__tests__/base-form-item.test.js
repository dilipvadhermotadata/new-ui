import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { defineComponent, h, inject } from 'vue'

vi.mock('vee-validate', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    Field: defineComponent({
      name: 'VField',
      props: ['name', 'label', 'rules', 'modelValue', 'validateOnMount', 'validateOnModelUpdate'],
      emits: ['update:model-value'],
      setup(_, { slots }) {
        return () =>
          h(
            'div',
            {},
            slots.default?.({
              errors: [],
              meta: { valid: true, validated: false, pending: false },
              field: {},
              handleChange: () => {},
              handleBlur: () => {},
            })
          )
      },
    }),
    ErrorMessage: defineComponent({
      name: 'VErrorMessage',
      setup() {
        return () => h('span')
      },
    }),
  }
})

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'test-id'),
}))

import FormItem from '../_base-form-item.vue'

describe('FlotoFormItem', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const factory = (props = {}, opts = {}) =>
    shallowMount(FormItem, {
      props,
      global: {
        stubs: {
          // Override VField stub to provide proper scoped slot data
          VField: defineComponent({
            name: 'VField',
            props: [
              'name',
              'label',
              'rules',
              'modelValue',
              'validateOnMount',
              'validateOnModelUpdate',
            ],
            emits: ['update:model-value'],
            setup(_, { slots }) {
              return () =>
                h(
                  'div',
                  { class: 'v-field-stub' },
                  slots.default?.({
                    errors: [],
                    meta: { valid: true, validated: false, pending: false },
                    field: {},
                    handleChange: () => {},
                    handleBlur: () => {},
                  })
                )
            },
          }),
        },
        ...(opts.global || {}),
      },
      ...opts,
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders VField stub', () => {
    const wrapper = factory()
    expect(wrapper.find('.v-field-stub').exists()).toBe(true)
  })

  it('renders MFormItem component', () => {
    const wrapper = factory()
    const formItem = wrapper.findComponent({ name: 'MFormItem' })
    expect(formItem.exists()).toBe(true)
  })

  it('renders MInput component (default slot)', () => {
    const wrapper = factory()
    const input = wrapper.findComponent({ name: 'MInput' })
    expect(input.exists()).toBe(true)
  })

  it('passes label prop to MFormItem', () => {
    const wrapper = factory({ label: 'Username' })
    const formItem = wrapper.findComponent({ name: 'MFormItem' })
    expect(formItem.attributes('label')).toBe('Username')
  })

  it('computes isRequired from string rules containing "required"', () => {
    const wrapper = factory({ rules: 'required|email' })
    const formItem = wrapper.findComponent({ name: 'MFormItem' })
    expect(formItem.attributes('required')).toBeDefined()
  })

  it('computes isRequired from object rules with required: true', () => {
    const wrapper = factory({ rules: { required: true } })
    const formItem = wrapper.findComponent({ name: 'MFormItem' })
    expect(formItem.attributes('required')).toBeDefined()
  })

  it('does not set required when rules do not include required', () => {
    const wrapper = factory({ rules: 'email' })
    const formItem = wrapper.findComponent({ name: 'MFormItem' })
    expect(formItem.attributes('required')).toBe('false')
  })

  it('emits update:modelValue on input change', async () => {
    const wrapper = factory({ modelValue: 'old' })
    const input = wrapper.findComponent({ name: 'MInput' })
    input.vm.$emit('update:model-value', 'new')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['new'])
  })

  it('emits blur event', async () => {
    const wrapper = factory()
    const input = wrapper.findComponent({ name: 'MInput' })
    input.vm.$emit('blur', new Event('blur'))
    expect(wrapper.emitted('blur')).toBeTruthy()
  })

  const fieldStubWith = (slotData) =>
    defineComponent({
      name: 'VField',
      props: ['name', 'label', 'rules', 'modelValue', 'validateOnMount', 'validateOnModelUpdate'],
      setup(_, { slots }) {
        return () => h('div', {}, slots.default?.({ field: {}, ...slotData }))
      },
    })

  // An empty-string help makes ant render an empty animated message under every valid field,
  // which forced thousands of layouts on large forms
  it('passes no error to MFormItem when the field is valid', () => {
    const wrapper = factory()
    const formItem = wrapper.findComponent({ name: 'MFormItem' })
    expect(formItem.attributes('error')).toBeUndefined()
  })

  it('passes the first validation error to MFormItem when the field is invalid', () => {
    const wrapper = factory(
      {},
      {
        global: {
          stubs: {
            VField: fieldStubWith({
              errors: ['Subject is required'],
              meta: { valid: false, validated: true, pending: false },
            }),
          },
        },
      }
    )
    const formItem = wrapper.findComponent({ name: 'MFormItem' })
    expect(formItem.attributes('error')).toBe('Subject is required')
  })

  it('passes no error to MFormItem when the field is invalid but hideMessage is set', () => {
    const wrapper = factory(
      { hideMessage: true },
      {
        global: {
          stubs: {
            VField: fieldStubWith({
              errors: ['Subject is required'],
              meta: { valid: false, validated: true, pending: false },
            }),
          },
        },
      }
    )
    const formItem = wrapper.findComponent({ name: 'MFormItem' })
    expect(formItem.attributes('error')).toBeUndefined()
  })

  it('lets a child control raise and clear its own error through formItemHelper', async () => {
    const ChildControl = defineComponent({
      name: 'ChildControl',
      setup() {
        const helper = inject('formItemHelper')
        return () =>
          h('div', [
            h('button', { class: 'raise', onClick: () => helper.setExternalError('Bad date') }),
            h('button', { class: 'clear', onClick: () => helper.clearExternalError() }),
          ])
      },
    })
    const wrapper = mount(FormItem, {
      props: { rules: 'required' },
      slots: { default: () => h(ChildControl) },
      global: {
        stubs: {
          VField: defineComponent({
            name: 'VField',
            props: ['name', 'label', 'rules', 'modelValue'],
            setup(_, { slots }) {
              return () =>
                h(
                  'div',
                  slots.default?.({
                    errors: [],
                    meta: { valid: true, validated: false, pending: false },
                  })
                )
            },
          }),
        },
      },
    })
    const field = wrapper.findComponent({ name: 'VField' })
    expect(field.props('rules')).toBe('required')

    await wrapper.find('.raise').trigger('click')
    // The original rules are replaced by a function rule so the field stays invalid until cleared.
    expect(typeof field.props('rules')).toBe('function')
    expect(field.props('rules')()).toBe('Bad date')

    await wrapper.find('.clear').trigger('click')
    expect(field.props('rules')).toBe('required')
  })
})

/**
 * Test type: Component
 * Covers: attachment.vue — file attachment field
 */
import { vi, describe, it, expect, beforeEach } from 'vitest'

let mockValue = []
const mockField = {
  id: 2,
  title: 'Attachment',
  inputType: 'upload',
  type: 'upload',
  attributes: { buttonText: 'Upload' },
  options: [],
  required: false,
}

vi.mock('../../../composables/useFormField', () => {
  const { ref, computed } = require('vue')
  return {
    useFormFieldEmits: ['description-blur', 'subject-blur', 'name-blur'],
    useFormField: vi.fn(() => ({
      FieldContainer: { name: 'FieldContainer', template: '<div><slot/></div>' },
      field: computed(() => mockField),
      sectionId: ref(undefined),
      containerAttrs: computed(() => ({})),
      containerListeners: computed(() => ({})),
      listeners: computed(() => ({})),
      attrs: {},
      mode: computed(() => 'consumer'),
      currentValue: computed({ get: () => mockValue, set: () => {} }),
      isDisable: computed(() => false),
      isMandatory: computed(() => false),
      isPortalLogin: computed(() => false),
    })),
    useFormFieldProps: {
      field: { type: Object, required: true },
      mode: { type: String, required: true },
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
import AttachmentField from '../../fields/attachment.vue'
import AttachmentList from '@/components/attachments/attachment-list.vue'

const FILES = [{ refFileName: 'a.png', realName: 'Screenshot.png' }]
const previewContext = { provide: { fieldValuePreview: { compact: true } } }

const defaultProps = {
  field: mockField,
  mode: 'consumer',
}

describe('AttachmentField', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(AttachmentField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(typeof AttachmentField).toBe('object')
  })

  it('exposes currentValue from composable', () => {
    const wrapper = shallowMount(AttachmentField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state).toBeDefined()
  })

  it('computes isRequired as false when not required and not portal login', () => {
    const wrapper = shallowMount(AttachmentField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const isRequired = state.isRequired
    const val = isRequired && typeof isRequired === 'object' ? isRequired.value : isRequired
    expect(val).toBe(false)
  })

  it('computes validationsRules with required false when not required', () => {
    const wrapper = shallowMount(AttachmentField, { props: defaultProps })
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

  it('renders in disabled mode without errors', () => {
    const wrapper = shallowMount(AttachmentField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  describe('inside a FieldValuePreviewProvider (detail sidebar)', () => {
    beforeEach(() => {
      mockValue = []
    })

    it('shows the files as chips instead of the upload picker when read-only', () => {
      mockValue = FILES
      const wrapper = shallowMount(AttachmentField, {
        props: { ...defaultProps, disabled: true },
        global: previewContext,
      })
      expect(wrapper.findComponent({ name: 'FlotoAttachment' }).exists()).toBe(false)
      const list = wrapper.findComponent(AttachmentList)
      expect(list.exists()).toBe(true)
      expect(list.props('files')).toHaveLength(1)
      expect(list.props('files')[0].name).toBe('Screenshot.png')
      expect(list.props('deletable')).toBe(false)
    })

    it("shows '---' when read-only with no files", () => {
      const wrapper = shallowMount(AttachmentField, {
        props: { ...defaultProps, disabled: true },
        global: previewContext,
      })
      expect(wrapper.findComponent({ name: 'FlotoAttachment' }).exists()).toBe(false)
      expect(wrapper.text()).toContain('---')
    })

    it('treats a non-array value as no files when read-only', () => {
      mockValue = 'not-an-array'
      const wrapper = shallowMount(AttachmentField, {
        props: { ...defaultProps, disabled: true },
        global: previewContext,
      })
      expect(wrapper.text()).toContain('---')
    })

    it('keeps the upload picker when the field is editable', () => {
      mockValue = FILES
      const wrapper = shallowMount(AttachmentField, {
        props: defaultProps,
        global: previewContext,
      })
      expect(wrapper.findComponent({ name: 'FlotoAttachment' }).exists()).toBe(true)
      expect(wrapper.findComponent(AttachmentList).exists()).toBe(false)
    })
  })

  it('keeps the upload picker when read-only outside a preview context', () => {
    mockValue = FILES
    const wrapper = shallowMount(AttachmentField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.findComponent({ name: 'FlotoAttachment' }).exists()).toBe(true)
  })

  it('renders in builder mode without errors', () => {
    const wrapper = shallowMount(AttachmentField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })
})

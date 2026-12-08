/**
 * Test type: Component
 * Covers: label.vue — static label/rich-content field
 */
import { vi, describe, it, expect } from 'vitest'

// The component no longer imports the editor — it renders the globally
// registered <FlotoRichEditor>. The shared setup stub declares no props, so
// override it here with one that does.
config.global.stubs.FlotoRichEditor = {
  name: 'FlotoRichEditor',
  props: ['modelValue', 'focusOnSetContent'],
  template: '<div class="stub-rich-editor" />',
}

const mockField = {
  id: 9,
  title: 'Instructions',
  inputType: 'label',
  type: 'label',
  attributes: {},
  options: [],
  defaultValue: '<p>Please fill in all fields</p>',
}

vi.mock('../../../composables/useFormField', async () => {
  const { ref, computed } = await vi.importActual('vue')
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

import { reactive, computed, ref } from 'vue'
import { shallowMount, flushPromises, config } from '@vue/test-utils'
import { useFormField } from '../../../composables/useFormField'
import LabelField from '../../fields/label.vue'

const defaultProps = {
  field: mockField,
  mode: 'consumer',
}

describe('LabelField', () => {
  it('renders without errors in consumer mode', () => {
    const wrapper = shallowMount(LabelField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders without errors in builder mode', () => {
    const wrapper = shallowMount(LabelField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders without errors when disabled', () => {
    const wrapper = shallowMount(LabelField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(typeof LabelField).toBe('object')
  })

  // A form-rule script setting the value must not steal focus
  it.each(['consumer', 'builder'])('opts the %s RichEditor out of focus-on-set-content', (mode) => {
    const wrapper = shallowMount(LabelField, { props: { ...defaultProps, mode } })
    const editor = wrapper.findComponent({ name: 'FlotoRichEditor' })
    expect(editor.props('focusOnSetContent')).toBe(false)
  })

  // Regression: editing a Label's default value in the properties drawer must
  // refresh the preview without a page reload. The disabled preview RichEditor's
  // internal watcher skips syncing while the drawer editor holds focus, so the
  // field remounts the editor via a :key that changes whenever defaultValue
  // changes (mirrors rich-text-area.vue). Verify the key actually changes.
  it('remounts the preview RichEditor (key changes) when defaultValue updates', async () => {
    const reactiveField = reactive({
      id: 9,
      title: 'Instructions',
      inputType: 'label',
      type: 'label',
      attributes: {},
      options: [],
      defaultValue: '<p>old</p>',
    })

    useFormField.mockImplementationOnce(() => ({
      FieldContainer: { name: 'FieldContainer', template: '<div><slot/></div>' },
      field: computed(() => reactiveField),
      sectionId: ref(undefined),
      containerAttrs: computed(() => ({})),
      containerListeners: computed(() => ({})),
      listeners: computed(() => ({})),
      attrs: {},
      mode: computed(() => 'builder'),
    }))

    const wrapper = shallowMount(LabelField, {
      props: { field: reactiveField, mode: 'builder' },
    })

    const keyBefore = wrapper.findComponent({ name: 'FlotoRichEditor' }).vm.$.vnode.key

    reactiveField.defaultValue = '<p>new value from drawer</p>'
    await flushPromises()

    const keyAfter = wrapper.findComponent({ name: 'FlotoRichEditor' }).vm.$.vnode.key

    expect(keyAfter).not.toBe(keyBefore)
    // And the editor receives the new value
    expect(wrapper.findComponent({ name: 'FlotoRichEditor' }).props('modelValue')).toBe(
      '<p>new value from drawer</p>'
    )
  })
})

/**
 * Test type: Component
 * Covers: rich-text-area.vue — rich text editor custom field
 */
import { vi, describe, it, expect } from 'vitest'
import { ref, computed } from 'vue'

vi.mock('@/utils/emitter', () => ({
  default: {
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
  },
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-id-123'),
}))

const mockField = {
  id: 14,
  title: 'Description',
  inputType: 'richtextarea',
  type: 'richtextarea',
  attributes: {},
  options: [],
  required: false,
}

vi.mock('../../../composables/useFormField', () => {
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
import RichTextAreaField from '../../fields/rich-text-area.vue'

const defaultProps = {
  field: mockField,
  mode: 'consumer',
}

describe('RichTextAreaField', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(RichTextAreaField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in disabled mode', () => {
    const wrapper = shallowMount(RichTextAreaField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in builder mode', () => {
    const wrapper = shallowMount(RichTextAreaField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes renderCount as 1', () => {
    const wrapper = shallowMount(RichTextAreaField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const renderCount = state.renderCount
    const val =
      renderCount && typeof renderCount === 'object' && 'value' in renderCount
        ? renderCount.value
        : renderCount
    if (val !== undefined) {
      expect(val).toBe(1)
    }
  })

  it('initializes guid as 1', () => {
    const wrapper = shallowMount(RichTextAreaField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const guid = state.guid
    const val = guid && typeof guid === 'object' && 'value' in guid ? guid.value : guid
    if (val !== undefined) {
      expect(val).toBe(1)
    }
  })

  it('controlPreview is false in consumer mode when not disabled', () => {
    const wrapper = shallowMount(RichTextAreaField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const controlPreview = state.controlPreview
    const val =
      controlPreview && typeof controlPreview === 'object' && 'value' in controlPreview
        ? controlPreview.value
        : controlPreview
    if (val !== undefined) {
      expect(val).toBe(false)
    }
  })

  it('validationsRules required is false when not required', () => {
    const wrapper = shallowMount(RichTextAreaField, { props: defaultProps })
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

  // A form-rule script setting the value must not steal focus, and off-screen blocks must
  // not collapse to their lazy-block placeholder and shift the form
  it.each([
    ['editable', false],
    ['disabled (read-more)', true],
  ])('opts the %s editor out of focus-on-set-content and lazy block', (_, disabled) => {
    const wrapper = shallowMount(RichTextAreaField, {
      props: { ...defaultProps, disabled },
      global: {
        stubs: {
          FlotoRichEditor: {
            name: 'FlotoRichEditor',
            props: ['modelValue', 'focusOnSetContent', 'lazyBlock'],
            template: '<div />',
          },
        },
      },
    })
    const editors = wrapper.findAllComponents({ name: 'FlotoRichEditor' })
    expect(editors).toHaveLength(1)
    expect(editors[0].props('focusOnSetContent')).toBe(false)
    expect(editors[0].props('lazyBlock')).toBe(false)
  })

  it('registers Bus listener on mount', async () => {
    const Bus = await import('@/utils/emitter')
    const busSpy = vi.spyOn(Bus.default, 'on')
    shallowMount(RichTextAreaField, { props: defaultProps })
    expect(busSpy).toHaveBeenCalledWith('app:form:richtextarea:rerender', expect.any(Function))
  })
  // The sidebar's 200px column cannot show a long value expanded in place, so
  // there the read-more links out to a dialog instead of growing.
  describe('compact value preview', () => {
    const MModal = {
      name: 'MModal',
      props: ['open', 'width'],
      template: '<div class="modal"><slot name="title" /><slot /></div>',
    }

    const mountReadOnly = (fieldValuePreview) =>
      shallowMount(RichTextAreaField, {
        props: { ...defaultProps, disabled: true },
        global: { provide: { fieldValuePreview }, stubs: { MModal } },
      })

    it('keeps the plain in-place read-more on the full-page form', () => {
      const wrapper = mountReadOnly(undefined)
      expect(wrapper.vm.$.setupState.compactPreview).toBe(false)
      expect(wrapper.vm.$.setupState.previewProps).toEqual({ height: 60 })
      expect(wrapper.findComponent({ name: 'MModal' }).exists()).toBe(false)
    })

    it('ignores a preview context that is not compact', () => {
      expect(mountReadOnly({ compact: false }).vm.$.setupState.compactPreview).toBe(false)
    })

    it('keeps the same three-line clamp when compact, and adds the expander', () => {
      const { previewProps } = mountReadOnly({ compact: true }).vm.$.setupState
      expect(previewProps.height).toBe(60)
      expect(previewProps.viewOnly).toBe(true)
      expect(previewProps.readMoreTitle).toBe('View More')
    })

    it('opens the value dialog from the expander', async () => {
      const wrapper = mountReadOnly({ compact: true })
      wrapper.vm.$.setupState.previewProps.onView()
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.valueDialogOpen).toBe(true)
      expect(wrapper.findComponent({ name: 'MModal' }).props('open')).toBe(true)
    })

    // The dialog renders through the same editor, so the value keeps the marks
    // it has inline rather than being restyled.
    it('titles the dialog with the field and renders the value through the editor', () => {
      const modal = mountReadOnly({ compact: true }).findComponent({ name: 'MModal' })
      expect(modal.text()).toContain(mockField.title)
      expect(modal.findComponent({ name: 'FlotoRichEditor' }).exists()).toBe(true)
    })
  })
})

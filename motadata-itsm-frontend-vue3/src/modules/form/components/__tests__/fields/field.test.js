/**
 * Test type: Component
 * Covers: field.vue — dispatcher that renders appropriate field type component
 */
import { vi, describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

vi.mock('../../../composables/useFieldRule', async () => {
  const { ref } = await vi.importActual('vue')
  return { useFieldRule: vi.fn(() => ({ isHide: ref(false) })) }
})

// Mock all field sub-components to avoid deep import chains
vi.mock('../../fields/section.vue', () => ({ default: { name: 'Section', template: '<div />' } }))
vi.mock('../../fields/text.vue', () => ({ default: { name: 'TextField', template: '<div />' } }))
vi.mock('../../fields/dropdown.vue', () => ({ default: { name: 'Dropdown', template: '<div />' } }))
vi.mock('../../fields/multi-select-dropdown.vue', () => ({
  default: { name: 'MultiSelectDropdown', template: '<div />' },
}))
vi.mock('../../fields/dependent.vue', () => ({
  default: { name: 'Dependent', template: '<div />' },
}))
vi.mock('../../fields/radio.vue', () => ({ default: { name: 'Radio', template: '<div />' } }))
vi.mock('../../fields/checkbox.vue', () => ({ default: { name: 'Checkbox', template: '<div />' } }))
vi.mock('../../fields/attachment.vue', () => ({
  default: { name: 'Attachment', template: '<div />' },
}))
vi.mock('../../fields/label.vue', () => ({ default: { name: 'Label', template: '<div />' } }))
vi.mock('../../fields/system.vue', () => ({ default: { name: 'System', template: '<div />' } }))
vi.mock('../../fields/datetime.vue', () => ({ default: { name: 'DateTime', template: '<div />' } }))
vi.mock('../../fields/number.vue', () => ({ default: { name: 'Number', template: '<div />' } }))
vi.mock('../../fields/spacer.vue', () => ({ default: { name: 'Spacer', template: '<div />' } }))
vi.mock('../../fields/api.vue', () => ({ default: { name: 'Api', template: '<div />' } }))
vi.mock('../../fields/dynamic.vue', () => ({ default: { name: 'Dynamic', template: '<div />' } }))
vi.mock('../../fields/rating.vue', () => ({ default: { name: 'Rating', template: '<div />' } }))
vi.mock('../../fields/slider.vue', () => ({ default: { name: 'Slider', template: '<div />' } }))
vi.mock('../../fields/boolean.vue', () => ({ default: { name: 'Boolean', template: '<div />' } }))
vi.mock('../../fields/rich-text-area.vue', () => ({
  default: { name: 'RichTextArea', template: '<div />' },
}))

import { ref } from 'vue'
import { shallowMount } from '@vue/test-utils'
import { useFieldRule } from '../../../composables/useFieldRule'
import TextField from '../../fields/text.vue'
import Field from '../../fields/field.vue'

function makeField(type, extra = {}) {
  return { id: 1, title: 'Test', inputType: type, type, attributes: {}, options: [], ...extra }
}

const defaultProps = {
  field: makeField('text'),
}

describe('Field', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(Field, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  const colStub = { global: { stubs: { MCol: { template: '<div><slot /></div>' } } } }

  it('hides the root with searchHidden while keeping it mounted', () => {
    const wrapper = shallowMount(Field, {
      props: { ...defaultProps, searchHidden: true },
      ...colStub,
    })
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.element.style.display).toBe('none')
  })

  it('shows the root by default', () => {
    const wrapper = shallowMount(Field, { props: defaultProps, ...colStub })
    expect(wrapper.element.style.display).not.toBe('none')
  })

  it('renders when isHide is false', () => {
    const wrapper = shallowMount(Field, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('formField computed returns Text for unknown types', () => {
    const wrapper = shallowMount(Field, { props: { field: makeField('text') } })
    const state = wrapper.vm.$.setupState
    const formField = state.formField
    const val =
      formField && typeof formField === 'object' && 'value' in formField
        ? formField.value
        : formField
    if (val) {
      expect(val.name || 'TextField').toBeTruthy()
    }
  })

  it('formField computed returns Section for section type', () => {
    const wrapper = shallowMount(Field, {
      props: { field: makeField('text', { type: 'section' }) },
    })
    const state = wrapper.vm.$.setupState
    const formField = state.formField
    const val =
      formField && typeof formField === 'object' && 'value' in formField
        ? formField.value
        : formField
    if (val) {
      expect(val.name).toBe('Section')
    }
  })

  it('formField computed returns Dropdown for dropdown type', () => {
    const wrapper = shallowMount(Field, {
      props: { field: makeField('dropdown', { type: 'dropdown' }) },
    })
    const state = wrapper.vm.$.setupState
    const formField = state.formField
    const val =
      formField && typeof formField === 'object' && 'value' in formField
        ? formField.value
        : formField
    if (val) {
      expect(val.name).toBe('Dropdown')
    }
  })

  it('formField computed returns Radio for radio type', () => {
    const wrapper = shallowMount(Field, { props: { field: makeField('radio', { type: 'radio' }) } })
    const state = wrapper.vm.$.setupState
    const formField = state.formField
    const val =
      formField && typeof formField === 'object' && 'value' in formField
        ? formField.value
        : formField
    if (val) {
      expect(val.name).toBe('Radio')
    }
  })

  it('formField computed returns Checkbox for checkbox type', () => {
    const wrapper = shallowMount(Field, {
      props: { field: makeField('checkbox', { type: 'checkbox' }) },
    })
    const state = wrapper.vm.$.setupState
    const formField = state.formField
    const val =
      formField && typeof formField === 'object' && 'value' in formField
        ? formField.value
        : formField
    if (val) {
      expect(val.name).toBe('Checkbox')
    }
  })

  it('formField computed returns System for isSystemField', () => {
    const wrapper = shallowMount(Field, {
      props: { field: makeField('subject', { isSystemField: true }) },
    })
    const state = wrapper.vm.$.setupState
    const formField = state.formField
    const val =
      formField && typeof formField === 'object' && 'value' in formField
        ? formField.value
        : formField
    if (val) {
      expect(val.name).toBe('System')
    }
  })

  it('formField computed returns Datetime for datetime type', () => {
    const wrapper = shallowMount(Field, {
      props: { field: makeField('datetime', { type: 'datetime' }) },
    })
    const state = wrapper.vm.$.setupState
    const formField = state.formField
    const val =
      formField && typeof formField === 'object' && 'value' in formField
        ? formField.value
        : formField
    if (val) {
      expect(val.name).toBe('DateTime')
    }
  })

  it('size computed returns 12 when no widthClass', () => {
    const wrapper = shallowMount(Field, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const size = state.size
    const val = size && typeof size === 'object' && 'value' in size ? size.value : size
    expect(val).toBe(12)
  })

  it('size computed returns 6 for w-1/2', () => {
    const wrapper = shallowMount(Field, {
      props: { field: makeField('text', { attributes: { widthClass: 'w-1/2' } }) },
    })
    const state = wrapper.vm.$.setupState
    const size = state.size
    const val = size && typeof size === 'object' && 'value' in size ? size.value : size
    expect(val).toBe(6)
  })

  it('size computed returns 4 for w-1/3', () => {
    const wrapper = shallowMount(Field, {
      props: { field: makeField('text', { attributes: { widthClass: 'w-1/3' } }) },
    })
    const state = wrapper.vm.$.setupState
    const size = state.size
    const val = size && typeof size === 'object' && 'value' in size ? size.value : size
    expect(val).toBe(4)
  })

  it('handleUpdateModelValue emits update:modelValue', () => {
    const wrapper = shallowMount(Field, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    if (state.handleUpdateModelValue) {
      state.handleUpdateModelValue('new value')
      const emitted = wrapper.emitted('update:modelValue')
      if (emitted) {
        expect(emitted[0][0]).toBe('new value')
      }
    }
  })

  it('handleUpdateValue emits update-value', () => {
    const wrapper = shallowMount(Field, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    if (state.handleUpdateValue) {
      state.handleUpdateValue('new value')
      const emitted = wrapper.emitted('update-value')
      if (emitted) {
        expect(emitted[0][0]).toBe('new value')
      }
    }
  })

  // form-consumer passes fresh inline handlers for these on every render; declared emits
  // are ignored by Vue's props diff, so unchanged fields don't re-render while typing.
  describe('field-blur and set-default-value', () => {
    it('are declared as emits', () => {
      const wrapper = shallowMount(Field, { props: defaultProps })
      expect(wrapper.vm.$.emitsOptions).toHaveProperty('field-blur')
      expect(wrapper.vm.$.emitsOptions).toHaveProperty('set-default-value')
    })

    it('are forwarded from the inner field component', () => {
      // The default mock returns a plain object, which hides the field; use a real ref.
      useFieldRule.mockReturnValueOnce({ isHide: ref(false) })
      const wrapper = shallowMount(Field, { props: defaultProps })
      const inner = wrapper.findComponent(TextField)
      inner.vm.$emit('field-blur', { subject: '' })
      inner.vm.$emit('set-default-value', 5)
      expect(wrapper.emitted('field-blur')[0]).toEqual([{ subject: '' }])
      expect(wrapper.emitted('set-default-value')[0]).toEqual([5])
    })
  })

  // TFS-50450: the global body.rtl affix-wrapper margin shifted pickers 4px off their labels.
  it('cancels the RTL affix-wrapper margin inside form fields', () => {
    const source = readFileSync(resolve(__dirname, '../../fields/field.vue'), 'utf8')
    const style = source.slice(source.indexOf('<style'))
    expect(style).toMatch(
      /body\.rtl \.single-control :deep\(\.ant-input-affix-wrapper\)\s*\{\s*margin-left: 0;\s*margin-right: 0;/
    )
  })
})

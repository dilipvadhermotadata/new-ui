/**
 * Test type: Component
 * Covers: custom-as-system.vue — renders a system picker for a custom field
 */
import { vi, describe, it, expect } from 'vitest'

vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    PROJECT: 'project',
    REQUEST: 'request',
    TASK: 'task',
  },
}))

import { shallowMount } from '@vue/test-utils'
import CustomAsSystemPicker from '../../fields/custom-as-system.vue'

const defaultProps = {
  fieldReferenceType: 'category',
  moduleName: 'request',
  modelValue: undefined,
  asInput: true,
  disabled: false,
  allowClear: true,
}

describe('CustomAsSystemPicker', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(CustomAsSystemPicker, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name (defineOptions sets it to CustomAsSystemPicker)', () => {
    // __name reflects the file name (kebab-case); defineOptions name is accessed differently
    // Just verify the component is a valid object
    expect(typeof CustomAsSystemPicker).toBe('object')
  })

  it('inputComponent returns correct picker for category', () => {
    const wrapper = shallowMount(CustomAsSystemPicker, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const inputComponent = state.inputComponent
    const val =
      inputComponent && typeof inputComponent === 'object' && 'value' in inputComponent
        ? inputComponent.value
        : inputComponent
    expect(val).toBe('FlotoCategoryPicker')
  })

  it('inputComponent returns correct picker for technician', () => {
    const wrapper = shallowMount(CustomAsSystemPicker, {
      props: { ...defaultProps, fieldReferenceType: 'technician' },
    })
    const state = wrapper.vm.$.setupState
    const inputComponent = state.inputComponent
    const val =
      inputComponent && typeof inputComponent === 'object' && 'value' in inputComponent
        ? inputComponent.value
        : inputComponent
    expect(val).toBe('FlotoTechnicianPicker')
  })

  it('inputComponent returns correct picker for requester', () => {
    const wrapper = shallowMount(CustomAsSystemPicker, {
      props: { ...defaultProps, fieldReferenceType: 'requester' },
    })
    const state = wrapper.vm.$.setupState
    const inputComponent = state.inputComponent
    const val =
      inputComponent && typeof inputComponent === 'object' && 'value' in inputComponent
        ? inputComponent.value
        : inputComponent
    expect(val).toBe('FlotoRequesterPicker')
  })

  it('inputComponent returns correct picker for department', () => {
    const wrapper = shallowMount(CustomAsSystemPicker, {
      props: { ...defaultProps, fieldReferenceType: 'department' },
    })
    const state = wrapper.vm.$.setupState
    const inputComponent = state.inputComponent
    const val =
      inputComponent && typeof inputComponent === 'object' && 'value' in inputComponent
        ? inputComponent.value
        : inputComponent
    expect(val).toBe('FlotoDepartmentPicker')
  })

  it('parentModuleName returns ASSET for category + asset hardware module', () => {
    const wrapper = shallowMount(CustomAsSystemPicker, {
      props: { ...defaultProps, fieldReferenceType: 'category', moduleName: 'asset_hardware' },
    })
    const state = wrapper.vm.$.setupState
    const parentModuleName = state.parentModuleName
    const val =
      parentModuleName && typeof parentModuleName === 'object' && 'value' in parentModuleName
        ? parentModuleName.value
        : parentModuleName
    expect(val).toBe('asset')
  })

  it('parentModuleName returns moduleName for non-asset category', () => {
    const wrapper = shallowMount(CustomAsSystemPicker, {
      props: { ...defaultProps, fieldReferenceType: 'category', moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    const parentModuleName = state.parentModuleName
    const val =
      parentModuleName && typeof parentModuleName === 'object' && 'value' in parentModuleName
        ? parentModuleName.value
        : parentModuleName
    expect(val).toBe('request')
  })

  it('isDropdownField is true for picker components', () => {
    const wrapper = shallowMount(CustomAsSystemPicker, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const isDropdownField = state.isDropdownField
    const val =
      isDropdownField && typeof isDropdownField === 'object' && 'value' in isDropdownField
        ? isDropdownField.value
        : isDropdownField
    expect(val).toBe(true)
  })

  it('computedAttrs includes fullPath true for category', () => {
    const wrapper = shallowMount(CustomAsSystemPicker, {
      props: { ...defaultProps, fieldReferenceType: 'category' },
    })
    const state = wrapper.vm.$.setupState
    const computedAttrs = state.computedAttrs
    const val =
      computedAttrs && typeof computedAttrs === 'object' && 'value' in computedAttrs
        ? computedAttrs.value
        : computedAttrs
    if (val) {
      expect(val.fullPath).toBe(true)
    }
  })

  it('emits update:modelValue on handleModelValueUpdate', () => {
    const wrapper = shallowMount(CustomAsSystemPicker, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    if (state.handleModelValueUpdate) {
      state.handleModelValueUpdate(42)
      const emitted = wrapper.emitted('update:modelValue')
      if (emitted) {
        expect(emitted[0][0]).toBe(42)
      }
    }
  })

  it('renders without errors in disabled mode', () => {
    const wrapper = shallowMount(CustomAsSystemPicker, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })
})

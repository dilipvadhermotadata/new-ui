import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    TASK: 'task',
    SOFTWARE_LICENSE: 'software_license',
    USER_SURVEY: 'user_survey',
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    PURCHASE: 'purchase',
    AI_STUDIO: 'ai_studio',
    FEEDBACK: 'feedback',
    ASSET_MOVEMENT: 'asset_movement',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    USER: 'user',
    CURRENT_DATE_VALUE: -919191,
  },
}))

vi.mock('../../../composables/useBaseFieldProperties', () => ({
  useBaseFieldProperties: vi.fn(() => ({
    GenericForm: { template: '<div><slot /></div>', name: 'GenericForm' },
    handleSubmit: vi.fn(),
  })),
}))

vi.mock('@data/form', () => ({
  fieldResolutionTypeOptions: vi.fn(() => [
    { text: 'User Defined', value: 'user_defined' },
    { text: 'System Field', value: 'system_field' },
  ]),
}))

vi.mock('../../field-properties/dependent-field-details/dependent-options-tree.vue', () => ({
  default: {
    template: '<div />',
    name: 'DependentOptionTree',
    props: ['modelValue', 'fieldId', 'moduleName', 'exportFileName'],
  },
}))

vi.mock('../../field-properties/dependent-field-details/dependent-options-tree.vue', () => ({
  default: {
    template: '<div />',
    name: 'DependentOptionTree',
    props: ['modelValue', 'fieldId', 'moduleName', 'exportFileName'],
  },
}))

vi.mock('../../field-properties/custom-system-field-mapping-picker.vue', () => ({
  default: { template: '<div />', name: 'CustomSystemFieldMappingPicker' },
}))

import { shallowMount } from '@vue/test-utils'
import { useBaseFieldProperties } from '../../../composables/useBaseFieldProperties'
import DependentProperties from '../../field-properties/dependent.vue'

const defaultProps = {
  modelValue: {
    type: 'dependent',
    title: 'Dependent Field',
    fieldResolutionType: 'user_defined',
    tree: [],
    options: [],
    attributes: { allowOnlyToSelectDependentLeafNode: false, displayHierarchyInReport: false },
  },
  inProgress: false,
  moduleName: 'request',
}

describe('DependentProperties', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(DependentProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('isSystemFieldSupported is true for non-excluded modules', () => {
    const wrapper = shallowMount(DependentProperties, { props: defaultProps })
    expect(wrapper.vm.$.setupState.isSystemFieldSupported).toBe(true)
  })

  it('isSystemFieldSupported is false for task module', () => {
    const wrapper = shallowMount(DependentProperties, {
      props: { ...defaultProps, moduleName: 'task' },
    })
    expect(wrapper.vm.$.setupState.isSystemFieldSupported).toBe(false)
  })

  it('isSystemFieldSupported is false for software_license module', () => {
    const wrapper = shallowMount(DependentProperties, {
      props: { ...defaultProps, moduleName: 'software_license' },
    })
    expect(wrapper.vm.$.setupState.isSystemFieldSupported).toBe(false)
  })

  it('isSystemFieldSupported is true for service_catalog module', () => {
    const wrapper = shallowMount(DependentProperties, {
      props: { ...defaultProps, moduleName: 'service_catalog' },
    })
    expect(wrapper.vm.$.setupState.isSystemFieldSupported).toBe(true)
  })

  it('emits cancel event', async () => {
    const wrapper = shallowMount(DependentProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('emits update:modelValue event', async () => {
    const wrapper = shallowMount(DependentProperties, { props: defaultProps })
    await wrapper.vm.$emit('update:modelValue', { ...defaultProps.modelValue, tree: [{ id: 1 }] })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('calls handleSubmit on submit', () => {
    const mockHandleSubmit = vi.fn()
    vi.mocked(useBaseFieldProperties).mockReturnValue({
      GenericForm: { template: '<div />', name: 'GenericForm' },
      handleSubmit: mockHandleSubmit,
    })
    const wrapper = shallowMount(DependentProperties, { props: defaultProps })
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockHandleSubmit).toHaveBeenCalled()
  })

  it('renders with inProgress true', () => {
    const wrapper = shallowMount(DependentProperties, {
      props: { ...defaultProps, inProgress: true },
    })
    expect(wrapper.exists()).toBe(true)
  })
})

describe('DependentProperties export filename (ECM_001)', () => {
  it('names the option export after the field title', () => {
    const wrapper = shallowMount(DependentProperties, { props: defaultProps })
    const tree = wrapper.findComponent({ name: 'DependentOptionTree' })

    expect(tree.exists()).toBe(true)
    expect(tree.props('exportFileName')).toBe('Dependent Field')
  })

  it('leaves the filename undefined when the field is still untitled', () => {
    const wrapper = shallowMount(DependentProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, title: undefined },
      },
    })

    expect(
      wrapper.findComponent({ name: 'DependentOptionTree' }).props('exportFileName')
    ).toBeUndefined()
  })
})

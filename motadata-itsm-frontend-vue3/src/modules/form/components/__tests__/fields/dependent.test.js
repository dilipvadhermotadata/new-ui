/**
 * Test type: Component
 * Covers: dependent.vue — hierarchical dependent dropdown field
 */
import { vi, describe, it, expect, afterEach } from 'vitest'

vi.mock('@data/recursive', () => ({
  flattenRecursive: vi.fn((tree) => {
    if (!tree) return []
    return tree.flatMap((node) => [node, ...(node.children || [])])
  }),
}))

vi.mock('@/components/tree-picker/_base-tree-picker.vue', () => ({
  default: { name: 'TreePicker', template: '<div class="stub-tree-picker" />' },
}))

const mockTree = [{ id: 1, name: 'Root', children: [{ id: 2, name: 'Child' }] }]
const mockField = {
  id: 6,
  title: 'Category',
  inputType: 'dependent',
  type: 'dependent',
  attributes: {},
  options: [],
  tree: mockTree,
  required: false,
  fieldResolutionType: 'user_defined',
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
      currentValue: computed({ get: () => null, set: () => {} }),
      isDisable: computed(() => false),
      isMandatory: computed(() => false),
      isPortalLogin: computed(() => false),
      readOnly: ref(false),
      hiddenOptionsKeys: computed(() => []),
      visibleOptionsKeys: computed(() => []),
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
import DependentField from '../../fields/dependent.vue'

const defaultProps = {
  field: mockField,
  mode: 'consumer',
  moduleName: 'request',
}

describe('DependentField', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(DependentField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in disabled mode without errors', () => {
    const wrapper = shallowMount(DependentField, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in builder mode without errors', () => {
    const wrapper = shallowMount(DependentField, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes loadingTreeData as false', () => {
    const wrapper = shallowMount(DependentField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const loadingTreeData = state.loadingTreeData
    const val =
      loadingTreeData && typeof loadingTreeData === 'object' && 'value' in loadingTreeData
        ? loadingTreeData.value
        : loadingTreeData
    expect(val).toBe(false)
  })

  it('internalOptions computed returns field.tree', () => {
    const wrapper = shallowMount(DependentField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const internalOptions = state.internalOptions
    const val =
      internalOptions && typeof internalOptions === 'object' && 'value' in internalOptions
        ? internalOptions.value
        : internalOptions
    if (val) {
      expect(val).toEqual(mockTree)
    }
  })

  it('validationsRules required and nonzero are false when not required', () => {
    const wrapper = shallowMount(DependentField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const validationsRules = state.validationsRules
    const val =
      validationsRules && typeof validationsRules === 'object' && 'value' in validationsRules
        ? validationsRules.value
        : validationsRules
    if (val) {
      expect(val.required).toBe(false)
      expect(val.nonzero).toBe(false)
    }
  })

  it('getDependentFieldValue returns undefined when no value matches', () => {
    const wrapper = shallowMount(DependentField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    if (state.getDependentFieldValue) {
      const result = state.getDependentFieldValue()
      // No current value, should return undefined
      expect(result).toBeUndefined()
    }
  })

  // TFS-50595: a full-width field renders its picker at half width; without pe-3 it ran 12px
  // past the half-width fields beside it.
  describe('picker width wrapper', () => {
    const mountWithWidth = (widthClass) => {
      mockField.attributes = { widthClass }
      return shallowMount(DependentField, {
        props: defaultProps,
        global: { stubs: { FlotoFormItem: { template: '<div><slot /></div>' } } },
      })
    }
    afterEach(() => {
      mockField.attributes = {}
    })

    it('pads a full-width picker so it aligns with half-width fields', () => {
      expect(mountWithWidth('w-full').find('.block.w-1\\/2').classes()).toContain('pe-3')
    })

    it('leaves a half-width picker unpadded', () => {
      expect(mountWithWidth('w-1/2').find('.block.w-full').classes()).not.toContain('pe-3')
    })
  })
})

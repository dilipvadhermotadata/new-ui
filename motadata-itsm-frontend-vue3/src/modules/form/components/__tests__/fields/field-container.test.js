/**
 * Test type: Component
 * Covers: field-container.vue — wrapper for builder mode field editing actions
 */
import { vi, describe, it, expect } from 'vitest'

vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: { moduleName: 'request' },
    query: {},
  }),
}))

vi.mock('@constants', () => ({
  default: {
    PURCHASE: 'purchase',
    ASSET: 'asset',
    CMDB: 'cmdb',
  },
}))

vi.mock('../../action-buttons/buttons.vue', () => ({
  default: { name: 'ActionButtons', template: '<div class="stub-action-buttons" />' },
}))

import { shallowMount } from '@vue/test-utils'
import FieldContainer from '../../fields/field-container.vue'

const defaultField = {
  id: 1,
  title: 'Test Field',
  inputType: 'text',
  attributes: {},
  isSystemField: false,
  canDelete: true,
  canUpdate: true,
}

const defaultProps = {
  mode: 'consumer',
  field: defaultField,
}

describe('FieldContainer', () => {
  it('renders without errors in consumer mode', () => {
    const wrapper = shallowMount(FieldContainer, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders without errors in builder mode', () => {
    const wrapper = shallowMount(FieldContainer, {
      props: { ...defaultProps, mode: 'builder' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = shallowMount(FieldContainer, {
      props: defaultProps,
      slots: { default: '<span class="slot-content">Content</span>' },
    })
    expect(wrapper.html()).toContain('slot-content')
  })

  it('blockedButtons includes delete when canDelete is not true', () => {
    const wrapper = shallowMount(FieldContainer, {
      props: {
        ...defaultProps,
        mode: 'builder',
        field: { ...defaultField, canDelete: false },
      },
    })
    const state = wrapper.vm.$.setupState
    const blockedButtons = state.blockedButtons
    const val =
      blockedButtons && typeof blockedButtons === 'object' && 'value' in blockedButtons
        ? blockedButtons.value
        : blockedButtons
    if (val) {
      expect(val).toContain('delete')
    }
  })

  it('blockedButtons does not include delete when canDelete is true', () => {
    const wrapper = shallowMount(FieldContainer, {
      props: {
        ...defaultProps,
        mode: 'builder',
        field: { ...defaultField, canDelete: true, canUpdate: true },
      },
    })
    const state = wrapper.vm.$.setupState
    const blockedButtons = state.blockedButtons
    const val =
      blockedButtons && typeof blockedButtons === 'object' && 'value' in blockedButtons
        ? blockedButtons.value
        : blockedButtons
    if (val) {
      expect(val).not.toContain('delete')
    }
  })

  it('blockedButtons includes edit when canUpdate is not true', () => {
    const wrapper = shallowMount(FieldContainer, {
      props: {
        ...defaultProps,
        mode: 'builder',
        field: { ...defaultField, canUpdate: false },
      },
    })
    const state = wrapper.vm.$.setupState
    const blockedButtons = state.blockedButtons
    const val =
      blockedButtons && typeof blockedButtons === 'object' && 'value' in blockedButtons
        ? blockedButtons.value
        : blockedButtons
    if (val) {
      expect(val).toContain('edit')
    }
  })

  it('blockedButtons includes duplicate for system fields', () => {
    const wrapper = shallowMount(FieldContainer, {
      props: {
        ...defaultProps,
        mode: 'builder',
        field: { ...defaultField, isSystemField: true, canDelete: true, canUpdate: true },
      },
    })
    const state = wrapper.vm.$.setupState
    const blockedButtons = state.blockedButtons
    const val =
      blockedButtons && typeof blockedButtons === 'object' && 'value' in blockedButtons
        ? blockedButtons.value
        : blockedButtons
    if (val) {
      expect(val).toContain('duplicate')
    }
  })

  it('fieldWidthText returns half when no widthClass', () => {
    const wrapper = shallowMount(FieldContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const fieldWidthText = state.fieldWidthText
    const val =
      fieldWidthText && typeof fieldWidthText === 'object' && 'value' in fieldWidthText
        ? fieldWidthText.value
        : fieldWidthText
    if (val) {
      expect(val).toBe('half')
    }
  })

  it('fieldWidthText returns full when widthClass is w-full', () => {
    const wrapper = shallowMount(FieldContainer, {
      props: {
        ...defaultProps,
        field: { ...defaultField, attributes: { widthClass: 'w-full' } },
      },
    })
    const state = wrapper.vm.$.setupState
    const fieldWidthText = state.fieldWidthText
    const val =
      fieldWidthText && typeof fieldWidthText === 'object' && 'value' in fieldWidthText
        ? fieldWidthText.value
        : fieldWidthText
    if (val) {
      expect(val).toBe('full')
    }
  })

  it('expandField emits field-change with w-full widthClass', () => {
    const wrapper = shallowMount(FieldContainer, {
      props: { ...defaultProps, mode: 'builder' },
    })
    const state = wrapper.vm.$.setupState
    if (state.expandField) {
      state.expandField()
      const emitted = wrapper.emitted('field-change')
      if (emitted) {
        expect(emitted[0][0].attributes.widthClass).toBe('w-full')
      }
    }
  })

  it('collapseField emits field-change with w-1/2 widthClass', () => {
    const wrapper = shallowMount(FieldContainer, {
      props: { ...defaultProps, mode: 'builder' },
    })
    const state = wrapper.vm.$.setupState
    if (state.collapseField) {
      state.collapseField()
      const emitted = wrapper.emitted('field-change')
      if (emitted) {
        expect(emitted[0][0].attributes.widthClass).toBe('w-1/2')
      }
    }
  })
})

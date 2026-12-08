import { vi, describe, it, expect, beforeEach } from 'vitest'

// All mocks before imports
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@utils/script-evaluator', () => ({
  default: vi.fn(() => Promise.resolve()),
}))

vi.mock('@data/value-type', () => ({
  clearValueForCustomField: vi.fn(() => null),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
    valueOf: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROJECT: 'project',
    TASK: 'task',
    CURRENT_DATE_VALUE: '__current_date__',
  },
}))

vi.mock('../../components/fields/field-container.vue', () => ({
  default: { name: 'FieldContainer', template: '<div />' },
}))

import { defineComponent } from 'vue'
import { mount } from '@vue/test-utils'
import Bus from '@utils/emitter'
import { useFormField } from '../useFormField'

function createWrapper(propsData = {}, emitFn = vi.fn()) {
  const props = {
    field: { id: 1, title: 'Test', inputType: 'text' },
    mode: 'view',
    applyFormRules: false,
    fieldRulesState: {},
    ...propsData,
  }

  const Dummy = defineComponent({
    props: {
      field: { type: Object, default: () => props.field },
      mode: { type: String, default: props.mode },
      applyFormRules: { type: [Boolean, Object], default: props.applyFormRules },
      fieldRulesState: { type: Object, default: () => props.fieldRulesState },
      modelValue: { default: undefined },
      value: { default: undefined },
      disabled: { type: Boolean, default: false },
      hideAction: { type: Boolean, default: false },
    },
    setup(p, { emit }) {
      return useFormField(p, emit)
    },
    template: '<div />',
  })

  return mount(Dummy, { props })
}

describe('useFormField', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns mode computed', () => {
    const wrapper = createWrapper({ mode: 'view' })
    expect(wrapper.vm.mode).toBe('view')
  })

  it('returns field computed', () => {
    const field = { id: 5, title: 'Subject', inputType: 'text' }
    const wrapper = createWrapper({ field })
    expect(wrapper.vm.field).toEqual(field)
  })

  it('currentValue returns modelValue when set', () => {
    const wrapper = createWrapper({ modelValue: 'hello' })
    expect(wrapper.vm.currentValue).toBe('hello')
  })

  it('currentValue returns value prop as fallback', () => {
    const wrapper = createWrapper({ value: 'fallback' })
    expect(wrapper.vm.currentValue).toBe('fallback')
  })

  it('isMandatory returns false in builder mode', () => {
    const wrapper = createWrapper({ mode: 'builder', applyFormRules: true })
    expect(wrapper.vm.isMandatory).toBe(false)
  })

  it('isMandatory returns false when applyFormRules is false', () => {
    const wrapper = createWrapper({ mode: 'view', applyFormRules: false })
    expect(wrapper.vm.isMandatory).toBe(false)
  })

  it('isMandatory reflects fieldRulesState when applyFormRules true', () => {
    const fieldRulesState = { 1: { mandatory: true } }
    const wrapper = createWrapper({ mode: 'view', applyFormRules: true, fieldRulesState })
    expect(wrapper.vm.isMandatory).toBe(true)
  })

  it('isDisable is false in builder mode with applyFormRules false', () => {
    const wrapper = createWrapper({ mode: 'builder', applyFormRules: false })
    expect(wrapper.vm.isDisable).toBeFalsy()
  })

  it('containerComponent returns FieldContainer in builder mode', () => {
    const wrapper = createWrapper({ mode: 'builder' })
    // FieldContainer is the imported component object
    expect(wrapper.vm.containerComponent).toBeDefined()
    expect(typeof wrapper.vm.containerComponent).toBe('object')
  })

  it('containerComponent returns "FlotoFormItem" in view mode', () => {
    const wrapper = createWrapper({ mode: 'view' })
    expect(wrapper.vm.containerComponent).toBe('FlotoFormItem')
  })

  it('containerComponent returns "FlotoFormItem" in create mode', () => {
    const wrapper = createWrapper({ mode: 'create' })
    expect(wrapper.vm.containerComponent).toBe('FlotoFormItem')
  })

  it('currentValue setter emits update:modelValue when mode is not builder', async () => {
    const emitFn = vi.fn()
    const Dummy = defineComponent({
      props: {
        field: { type: Object, default: () => ({ id: 1, title: 'Test', inputType: 'text' }) },
        mode: { type: String, default: 'view' },
        applyFormRules: { default: false },
        fieldRulesState: { default: () => ({}) },
        modelValue: { default: undefined },
        value: { default: undefined },
        disabled: { default: false },
        hideAction: { default: false },
      },
      setup(p, { emit }) {
        return useFormField(p, emit)
      },
      template: '<div />',
    })
    const wrapper = mount(Dummy, {
      props: { mode: 'view' },
    })
    wrapper.vm.currentValue = 'newValue'
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['newValue'])
  })

  it('currentValue setter does not emit in builder mode', () => {
    const Dummy = defineComponent({
      props: {
        field: { type: Object, default: () => ({ id: 1, title: 'Test', inputType: 'text' }) },
        mode: { type: String, default: 'builder' },
        applyFormRules: { default: false },
        fieldRulesState: { default: () => ({}) },
        modelValue: { default: undefined },
        value: { default: undefined },
        disabled: { default: false },
        hideAction: { default: false },
      },
      setup(p, { emit }) {
        return useFormField(p, emit)
      },
      template: '<div />',
    })
    const wrapper = mount(Dummy, { props: { mode: 'builder' } })
    wrapper.vm.currentValue = 'newValue'
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('applyFormRules computed reflects props.applyFormRules', () => {
    const wrapper = createWrapper({ applyFormRules: true })
    expect(wrapper.vm.applyFormRules).toBe(true)
  })

  it('FieldContainer is returned from useFormField', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.FieldContainer).toBeDefined()
  })

  it('currentValue returns Moment valueOf for datetime field with CURRENT_DATE_VALUE', () => {
    const field = { id: 1, title: 'Date', inputType: 'datetime' }
    const wrapper = createWrapper({ field, modelValue: '__current_date__' })
    // Moment mock returns valueOf() === 1000
    expect(wrapper.vm.currentValue).toBe(1000)
  })

  it('hiddenOptionsKeys returns empty array in builder mode', () => {
    const wrapper = createWrapper({ mode: 'builder', applyFormRules: true })
    expect(wrapper.vm.hiddenOptionsKeys).toEqual([])
  })

  it('hiddenOptionsKeys returns empty array when applyFormRules is false', () => {
    const wrapper = createWrapper({ mode: 'view', applyFormRules: false })
    expect(wrapper.vm.hiddenOptionsKeys).toEqual([])
  })

  it('hiddenOptionsKeys reflects fieldRulesState.hiddenOptionsKeys when rules are applied', () => {
    const fieldRulesState = { 1: { hiddenOptionsKeys: ['opt1', 'opt2'] } }
    const wrapper = createWrapper({ mode: 'view', applyFormRules: true, fieldRulesState })
    expect(wrapper.vm.hiddenOptionsKeys).toEqual(['opt1', 'opt2'])
  })

  it('visibleOptionsKeys returns empty array in builder mode', () => {
    const wrapper = createWrapper({ mode: 'builder', applyFormRules: true })
    expect(wrapper.vm.visibleOptionsKeys).toEqual([])
  })

  it('filterData returns empty array in builder mode', () => {
    const wrapper = createWrapper({ mode: 'builder', applyFormRules: true })
    expect(wrapper.vm.filterData).toEqual([])
  })

  it('containerAttrs includes mode and hide-action', () => {
    const wrapper = createWrapper({ mode: 'view', hideAction: true })
    expect(wrapper.vm.containerAttrs['mode']).toBe('view')
    expect(wrapper.vm.containerAttrs['hide-action']).toBe(true)
  })

  it('containerListeners returns empty object in non-builder mode', () => {
    const wrapper = createWrapper({ mode: 'view' })
    const listeners = wrapper.vm.containerListeners
    expect(Object.keys(listeners).length).toBe(0)
  })

  it('singleFieldRulesState uses paramName for system fields', () => {
    const field = {
      id: 1,
      title: 'Subject',
      inputType: 'text',
      isSystemField: true,
      paramName: 'subject',
    }
    const fieldRulesState = { subject: { mandatory: true } }
    const wrapper = createWrapper({ field, mode: 'view', applyFormRules: true, fieldRulesState })
    expect(wrapper.vm.isMandatory).toBe(true)
  })

  // Entry point for MS.setOptions() in custom scripts.
  describe('form:helper:set:options handler', () => {
    const dropdownField = { id: 2, title: 'Category', inputType: 'dropdown' }

    const mountAndGetHandler = () => {
      const wrapper = createWrapper({ field: dropdownField, mode: 'view' })
      const registration = Bus.on.mock.calls.filter(
        ([event]) => event === 'form:helper:set:options'
      )
      expect(registration.length).toBe(1)
      return { wrapper, handler: registration[0][1] }
    }

    it('subscribes on mount and unsubscribes on unmount', () => {
      const { wrapper, handler } = mountAndGetHandler()
      wrapper.unmount()
      expect(Bus.off).toHaveBeenCalledWith('form:helper:set:options', handler)
    })

    it('normalizes string options into key/value/text', () => {
      const { wrapper, handler } = mountAndGetHandler()
      handler({ field: 'category', options: ['Hardware', 'Network'] })
      expect(wrapper.vm.fieldOptions).toEqual([
        { key: 'Hardware', value: 'Hardware', text: 'Hardware' },
        { key: 'Network', value: 'Network', text: 'Network' },
      ])
    })

    it('keeps value and label separate for { value, text } options', () => {
      const { wrapper, handler } = mountAndGetHandler()
      handler({
        field: 'category',
        options: [
          { value: 'Hardware', text: 'Donanım' },
          { value: 'Network', label: 'Ağ' },
        ],
      })
      expect(wrapper.vm.fieldOptions).toEqual([
        { key: 'Hardware', value: 'Hardware', text: 'Donanım' },
        { key: 'Network', value: 'Network', text: 'Ağ' },
      ])
    })

    it('ignores events addressed to a different field', () => {
      const { wrapper, handler } = mountAndGetHandler()
      handler({ field: 'priority', options: ['Hardware'] })
      expect(wrapper.vm.fieldOptions).toEqual([])
    })

    it('clears options when given a null list', () => {
      const { wrapper, handler } = mountAndGetHandler()
      handler({ field: 'category', options: ['Hardware'] })
      handler({ field: 'category', options: null })
      expect(wrapper.vm.fieldOptions).toEqual([])
    })
  })
})

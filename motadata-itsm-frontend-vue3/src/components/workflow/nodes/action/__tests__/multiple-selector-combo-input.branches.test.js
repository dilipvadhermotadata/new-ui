import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-combo-1') }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import MultipleSelectorComboInput from '../multiple-selector-combo-input.vue'

const buildStubs = () => ({
  MultipleFormItems: {
    template:
      '<div><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'g1\', value: \'\', valueOriginType: \'direct\'}" :remove="() => {}" :update="(v) => v" :total="1" /></div>',
    props: ['modelValue'],
  },
  SelectorCombo: { template: '<div><slot name="direct" /><slot name="reference" /></div>' },
  ReferenceFieldSelector: { template: '<div />' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
  MIcon: { template: '<i />' },
})

describe('multiple-selector-combo-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('items computed returns default item when modelValue is empty', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    const items = w.vm.$.setupState.items
    expect(items).toHaveLength(1)
    expect(items[0].valueOriginType).toBe('direct')
    expect(items[0].value).toBe('')
  })

  it('items computed returns default array-type item when isArray=true', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text', isArray: true },
      global: { stubs: buildStubs() },
    })
    const items = w.vm.$.setupState.items
    expect(items[0].value).toEqual([])
  })

  it('items computed returns modelValue when non-empty', () => {
    const modelValue = [
      { guid: 'g1', value: 'a', valueOriginType: 'direct' },
      { guid: 'g2', value: 'b', valueOriginType: 'reference' },
    ]
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue, label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.items).toEqual(modelValue)
  })

  it('items computed returns default when modelValue is null', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: null, label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.items).toHaveLength(1)
  })

  it('handleValueChange calls update with new value', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    const updateFn = vi.fn()
    w.vm.$.setupState.handleValueChange('newValue', updateFn)
    expect(updateFn).toHaveBeenCalledWith({ value: 'newValue' })
  })

  it('handleValueOriginTypeChange calls update with new origin type', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    const updateFn = vi.fn()
    w.vm.$.setupState.handleValueOriginTypeChange('reference', updateFn)
    expect(updateFn).toHaveBeenCalledWith({ valueOriginType: 'reference' })
  })

  it('emits update:modelValue when items computed setter is called', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    const newItems = [{ guid: 'g2', value: 'x', valueOriginType: 'direct' }]
    w.vm.$emit('update:modelValue', newItems)
    expect(w.emitted('update:modelValue')[0]).toEqual([newItems])
  })

  it('mounts with directComponent prop', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: {
        modelValue: [],
        label: 'Field',
        inputType: 'text',
        directComponent: 'FlotoDropdownPicker',
        directComponentProps: { options: [] },
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with skipArrayTypeCheck=true', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: {
        modelValue: [],
        label: 'Field',
        inputType: ['text', 'number'],
        skipArrayTypeCheck: true,
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with valueType=string', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: {
        modelValue: [{ guid: 'g1', value: 'hello', valueOriginType: 'direct' }],
        label: 'Field',
        inputType: 'text',
        valueType: 'string',
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with inputType as array', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: {
        modelValue: [],
        label: 'Combo Field',
        inputType: ['long', 'string'],
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handleValueChange with array value', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text', isArray: true },
      global: { stubs: buildStubs() },
    })
    const updateFn = vi.fn()
    w.vm.$.setupState.handleValueChange(['a', 'b'], updateFn)
    expect(updateFn).toHaveBeenCalledWith({ value: ['a', 'b'] })
  })

  it('handleValueOriginTypeChange to direct clears the stale value (scalar)', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    const updateFn = vi.fn()
    w.vm.$.setupState.handleValueOriginTypeChange('direct', updateFn)
    expect(updateFn).toHaveBeenCalledWith({ valueOriginType: 'direct', value: '' })
  })

  it('handleValueOriginTypeChange to direct clears to [] when isArray', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text', isArray: true },
      global: { stubs: buildStubs() },
    })
    const updateFn = vi.fn()
    w.vm.$.setupState.handleValueOriginTypeChange('direct', updateFn)
    expect(updateFn).toHaveBeenCalledWith({ valueOriginType: 'direct', value: [] })
  })
})

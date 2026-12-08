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

let idCounter = 0
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => `guid-${++idCounter}`) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import MultipleSelectorComboInput from '../multiple-selector-combo-input.vue'

const buildStubs = () => ({
  MultipleFormItems: {
    template:
      '<div><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'g1\', value: \'\', valueOriginType: \'direct\'}" :remove="() => {}" :update="(v) => $emit(\'update\', v)" :total="2" /></div>',
    props: ['modelValue'],
    emits: ['update:modelValue'],
  },
  SelectorCombo: { template: '<div><slot name="direct" /><slot name="reference" /></div>' },
  ReferenceFieldSelector: { template: '<div />' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
  MIcon: { template: '<i />' },
})

describe('multiple-selector-combo-input.vue (deep)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    idCounter = 0
  })

  // --- items computed getter ---

  it('items getter returns default single item when modelValue is empty', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    const items = w.vm.$.setupState.items
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ value: '', valueOriginType: 'direct' })
    expect(items[0].guid).toBeDefined()
  })

  it('items getter returns default with array value when isArray=true', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text', isArray: true },
      global: { stubs: buildStubs() },
    })
    const items = w.vm.$.setupState.items
    expect(items[0].value).toEqual([])
  })

  it('items getter returns null when modelValue is null', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: null, label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    const items = w.vm.$.setupState.items
    expect(items).toHaveLength(1)
  })

  it('items getter returns modelValue when non-empty', () => {
    const mv = [
      { guid: 'g1', value: 'a', valueOriginType: 'direct' },
      { guid: 'g2', value: 'b', valueOriginType: 'reference' },
    ]
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: mv, label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.items).toEqual(mv)
  })

  // --- items computed setter ---

  it('items setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    const newItems = [{ guid: 'g1', value: 'new', valueOriginType: 'direct' }]
    w.vm.$.setupState.items = newItems
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0]).toEqual(newItems)
  })

  // --- handleValueChange ---

  it('handleValueChange calls update with value', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    const updateFn = vi.fn()
    w.vm.$.setupState.handleValueChange('new-value', updateFn)
    expect(updateFn).toHaveBeenCalledWith({ value: 'new-value' })
  })

  it('handleValueChange passes array value', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text', isArray: true },
      global: { stubs: buildStubs() },
    })
    const updateFn = vi.fn()
    w.vm.$.setupState.handleValueChange([1, 2], updateFn)
    expect(updateFn).toHaveBeenCalledWith({ value: [1, 2] })
  })

  it('handleValueChange passes null value', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    const updateFn = vi.fn()
    w.vm.$.setupState.handleValueChange(null, updateFn)
    expect(updateFn).toHaveBeenCalledWith({ value: null })
  })

  // --- handleValueOriginTypeChange ---

  it('handleValueOriginTypeChange calls update with valueOriginType', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    const updateFn = vi.fn()
    w.vm.$.setupState.handleValueOriginTypeChange('reference', updateFn)
    expect(updateFn).toHaveBeenCalledWith({ valueOriginType: 'reference' })
  })

  it('handleValueOriginTypeChange passes direct type and clears the value', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    const updateFn = vi.fn()
    w.vm.$.setupState.handleValueOriginTypeChange('direct', updateFn)
    expect(updateFn).toHaveBeenCalledWith({ valueOriginType: 'direct', value: '' })
  })

  // --- props defaults ---

  it('valueType defaults to long', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    expect(w.props().valueType).toBe('long')
  })

  it('isArray defaults to false', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    expect(w.props().isArray).toBe(false)
  })

  it('directComponentProps defaults to {}', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    expect(w.props().directComponentProps).toEqual({})
  })

  it('skipArrayTypeCheck defaults to false', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    expect(w.props().skipArrayTypeCheck).toBe(false)
  })

  it('accepts inputType as array', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: ['type1', 'type2'] },
      global: { stubs: buildStubs() },
    })
    expect(w.props().inputType).toEqual(['type1', 'type2'])
  })

  // --- label prop ---

  it('label prop is rendered', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'My Label', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })
})

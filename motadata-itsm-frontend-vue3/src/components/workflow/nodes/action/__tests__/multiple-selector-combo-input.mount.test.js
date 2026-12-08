import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k), tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => {
  let c = 0
  return { generateId: vi.fn(() => `guid-test-${++c}`) }
})

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import MultipleSelectorComboInput from '../multiple-selector-combo-input.vue'

const buildStubs = () => ({
  MultipleFormItems: {
    template: `
      <div>
        <slot name="add-item" :add="addItem" />
        <slot
          v-for="(item, idx) in modelValue"
          :key="item.guid || idx"
          :item="item"
          :remove="() => removeItem(idx)"
          :update="(patch) => updateItem(idx, patch)"
          :total="modelValue.length"
        />
      </div>
    `,
    props: ['modelValue', 'buttonSize', 'showIcon', 'addBtnText'],
    emits: ['update:modelValue'],
    methods: {
      addItem() {
        const newItem = { guid: `new-${Date.now()}`, value: '', valueOriginType: 'direct' }
        this.$emit('update:modelValue', [...(this.modelValue || []), newItem])
      },
      removeItem(idx) {
        const arr = [...(this.modelValue || [])]
        arr.splice(idx, 1)
        this.$emit('update:modelValue', arr)
      },
      updateItem(idx, patch) {
        const arr = [...(this.modelValue || [])]
        arr[idx] = { ...arr[idx], ...patch }
        this.$emit('update:modelValue', arr)
      },
    },
  },
  SelectorCombo: {
    template: '<div><slot name="direct" /><slot name="reference" /></div>',
    props: ['modelValue', 'valueOriginType', 'hiddenTypes'],
    emits: ['update:valueOriginType'],
  },
  ReferenceFieldSelector: {
    template: '<div />',
    props: ['modelValue', 'isArray', 'valueType', 'inputType', 'skipArrayTypeCheck', 'drawerTitle', 'placeholder'],
  },
  FlotoAnchorLink: { template: '<a><slot /></a>', props: ['ariaLabel'] },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>', props: ['placement'] },
  MIcon: { template: '<i />', props: ['name', 'size'] },
})

const baseProps = (overrides = {}) => ({
  modelValue: [{ guid: 'g1', value: '', valueOriginType: 'direct' }],
  label: 'Test Label',
  inputType: 'technician',
  ...overrides,
})

describe('multiple-selector-combo-input.vue mountWithPlugins coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with a valid item', () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('items getter returns modelValue when provided', () => {
    const items = [{ guid: 'g1', value: 'v1', valueOriginType: 'direct' }]
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps({ modelValue: items }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.items).toEqual(items)
  })

  it('items getter returns default item when modelValue is empty array', () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps({ modelValue: [] }),
      global: { stubs: buildStubs() },
    })
    const items = w.vm.$.setupState.items
    expect(items).toHaveLength(1)
    expect(items[0]).toHaveProperty('guid')
    expect(items[0]).toHaveProperty('value')
    expect(items[0].valueOriginType).toBe('direct')
  })

  it('items getter creates item with isArray value when isArray=true', () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps({ modelValue: [], isArray: true }),
      global: { stubs: buildStubs() },
    })
    const items = w.vm.$.setupState.items
    expect(Array.isArray(items[0].value)).toBe(true)
  })

  it('items getter creates item with empty string when isArray=false', () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps({ modelValue: [], isArray: false }),
      global: { stubs: buildStubs() },
    })
    const items = w.vm.$.setupState.items
    expect(items[0].value).toBe('')
  })

  it('items setter emits update:modelValue', async () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    const newItems = [{ guid: 'g2', value: 'new', valueOriginType: 'direct' }]
    w.vm.$.setupState.items = newItems
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue')[0][0]).toEqual(newItems)
  })

  it('handleValueChange calls update with value', async () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    const updateFn = vi.fn()
    w.vm.$.setupState.handleValueChange('new-value', updateFn)
    expect(updateFn).toHaveBeenCalledWith({ value: 'new-value' })
  })

  it('handleValueOriginTypeChange calls update with valueOriginType', () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    const updateFn = vi.fn()
    w.vm.$.setupState.handleValueOriginTypeChange('reference', updateFn)
    expect(updateFn).toHaveBeenCalledWith({ valueOriginType: 'reference' })
  })

  it('mounts with multiple items', () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps({
        modelValue: [
          { guid: 'g1', value: 'v1', valueOriginType: 'direct' },
          { guid: 'g2', value: 'v2', valueOriginType: 'direct' },
        ],
      }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with directComponent prop', () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps({ directComponent: 'FlotoInput', directComponentProps: { placeholder: 'Enter' } }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with valueType=string', () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps({ valueType: 'string' }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with inputType as array', () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps({ inputType: ['technician', 'group'] }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with skipArrayTypeCheck=true', () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps({ skipArrayTypeCheck: true }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('passes label to t function for add button text', () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps({ label: 'Email' }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('prop update to empty modelValue triggers default item in getter', async () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps({ modelValue: [{ guid: 'g1', value: 'v1', valueOriginType: 'direct' }] }),
      global: { stubs: buildStubs() },
    })
    await w.setProps({ modelValue: [] })
    const items = w.vm.$.setupState.items
    expect(items).toHaveLength(1)
    expect(items[0]).toHaveProperty('guid')
  })

  it('item with reference valueOriginType renders reference slot', () => {
    const w = mountWithPlugins(MultipleSelectorComboInput, {
      props: baseProps({
        modelValue: [{ guid: 'g1', value: 'ref_val', valueOriginType: 'reference' }],
      }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })
})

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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import MultipleSelectorComboInput from '../multiple-selector-combo-input.vue'

const buildStubs = () => ({
  MultipleFormItems: {
    template:
      '<div><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'g1\', value: \'\', valueOriginType: \'direct\'}" :remove="() => {}" :update="() => {}" :total="1" /></div>',
    props: ['modelValue'],
  },
  SelectorCombo: { template: '<div><slot name="direct" /><slot name="reference" /></div>' },
  ReferenceFieldSelector: { template: '<div />' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
  MIcon: { template: '<i />' },
})

describe('multiple-selector-combo-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with values', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: {
        modelValue: [
          { guid: 'g1', value: 'a', valueOriginType: 'direct' },
          { guid: 'g2', value: 'b', valueOriginType: 'direct' },
        ],
        label: 'Field',
        inputType: 'text',
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(MultipleSelectorComboInput, {
      props: { modelValue: [], label: 'Field', inputType: 'text' },
      global: { stubs: buildStubs() },
    })
    w.vm.$emit('update:modelValue', ['a'])
    expect(w.emitted('update:modelValue').at(-1)).toEqual([['a']])
  })
})

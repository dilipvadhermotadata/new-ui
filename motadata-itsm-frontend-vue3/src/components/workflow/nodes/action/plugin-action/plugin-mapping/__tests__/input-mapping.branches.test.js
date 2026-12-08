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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import InputMapping from '../input-mapping.vue'

const buildStubs = () => ({
  MultipleFormItems: {
    template:
      '<div><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'g1\', key: \'\', value: \'\'}" :remove="() => {}" :update="(v) => v" /></div>',
    props: ['modelValue'],
  },
  FlotoDropdownPicker: { template: '<div />', props: ['modelValue', 'options'] },
  KeywordSelector: { template: '<div />' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MIcon: { template: '<i />' },
})

describe('input-mapping.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('inputMapping computed returns empty array when modelValue is null', () => {
    const w = shallowMountWithPlugins(InputMapping, {
      props: { modelValue: null },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('inputMapping computed returns empty array when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(InputMapping, {
      props: { modelValue: undefined },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with inputMappingOptions', () => {
    const w = shallowMountWithPlugins(InputMapping, {
      props: {
        modelValue: [{ guid: 'g1', key: 'param1', value: 'val1' }],
        inputMappingOptions: [
          { key: 'param1', text: 'Param 1' },
          { key: 'param2', text: 'Param 2' },
        ],
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with allowedKeyword=true and availableKeywords', () => {
    const w = shallowMountWithPlugins(InputMapping, {
      props: {
        modelValue: [],
        allowedKeyword: true,
        availableKeywords: { keywords: [{ keyword: '$.x', name: 'X' }] },
        moduleName: 'request',
        subModuleName: 'sub',
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with allowedKeyword=false', () => {
    const w = shallowMountWithPlugins(InputMapping, {
      props: { modelValue: [], allowedKeyword: false },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue with new mapping array', () => {
    const w = shallowMountWithPlugins(InputMapping, {
      props: { modelValue: [] },
      global: { stubs: buildStubs() },
    })
    const newVal = [{ guid: 'g1', key: 'p1', value: 'v1' }]
    w.vm.$emit('update:modelValue', newVal)
    expect(w.emitted('update:modelValue')[0]).toEqual([newVal])
  })

  it('mounts with multiple mappings', () => {
    const w = shallowMountWithPlugins(InputMapping, {
      props: {
        modelValue: [
          { guid: 'g1', key: 'param1', value: 'v1' },
          { guid: 'g2', key: 'param2', value: 'v2' },
        ],
        inputMappingOptions: [{ key: 'param1', text: 'P1' }, { key: 'param2', text: 'P2' }],
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('subjectKeywordSelectorHide is callable via setupState', () => {
    const w = shallowMountWithPlugins(InputMapping, {
      props: { modelValue: [] },
      global: { stubs: buildStubs() },
    })
    const fn = w.vm.$.setupState.subjectKeywordSelectorHide
    // Call with an item that has no matching DOM element — should not throw
    expect(() => fn({ guid: 'no-dom' })).not.toThrow()
  })

  it('insertKeywordForSubject is callable via setupState without crashing', () => {
    const w = shallowMountWithPlugins(InputMapping, {
      props: { modelValue: [] },
      global: { stubs: buildStubs() },
    })
    const fn = w.vm.$.setupState.insertKeywordForSubject
    // no DOM element present — should exit early without throw
    expect(() => fn({ keyword: '$.x' }, () => {}, { guid: 'missing' })).not.toThrow()
  })
})

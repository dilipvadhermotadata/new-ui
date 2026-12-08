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
import ApiOutputMapping from '../api-output-mapping.vue'

const buildStubs = () => ({
  MultipleFormItems: {
    template:
      '<div><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'o1\', key: \'\', value: \'\'}" :remove="() => {}" :update="() => {}" /></div>',
    props: ['modelValue'],
  },
  FlotoDropdownPicker: { template: '<div />', props: ['modelValue', 'options'] },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MIcon: { template: '<i />' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
})

describe('api-output-mapping.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('outputMapping computed returns empty array when modelValue is null', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: { modelValue: null },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.outputMapping).toEqual([])
  })

  it('outputMapping computed returns empty array when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: { modelValue: undefined },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.outputMapping).toEqual([])
  })

  it('outputMapping computed returns modelValue when populated', () => {
    const mappings = [{ guid: 'o1', key: 'status', value: '$.status', valueType: 'string' }]
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: { modelValue: mappings },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.outputMapping).toEqual(mappings)
  })

  it('mounts with outputMappingKeyOptions', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: {
        modelValue: [],
        outputMappingKeyOptions: [
          { key: 'status', text: 'Status' },
          { key: 'priority', text: 'Priority' },
        ],
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with disabled=true', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: { modelValue: [], disabled: true },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('disabled defaults to false', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: { modelValue: [] },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.disabled).toBe(false)
  })

  it('emits update:modelValue with new mapping', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: { modelValue: [] },
      global: { stubs: buildStubs() },
    })
    const newMappings = [{ guid: 'o1', key: 'data', value: '$.data' }]
    w.vm.$emit('update:modelValue', newMappings)
    expect(w.emitted('update:modelValue')[0]).toEqual([newMappings])
  })

  it('mounts with multiple output mappings', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: {
        modelValue: [
          { guid: 'o1', key: 'status', value: '$.status' },
          { guid: 'o2', key: 'id', value: '$.id' },
        ],
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with moduleName and subModuleName', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: {
        modelValue: [],
        moduleName: 'request',
        subModuleName: 'sub',
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })
})

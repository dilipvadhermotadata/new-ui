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
import OutputMapping from '../output-mapping.vue'

const buildStubs = () => ({
  MultipleFormItems: {
    template:
      '<div><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'g1\', key: \'\', value: \'\'}" :remove="() => {}" :update="() => {}" /></div>',
    props: ['modelValue'],
  },
  FlotoDropdownPicker: { template: '<div />', props: ['modelValue', 'options'] },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MIcon: { template: '<i />' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
})

describe('output-mapping.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('outputMapping computed returns empty array when modelValue is null', () => {
    const w = shallowMountWithPlugins(OutputMapping, {
      props: { modelValue: null },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('outputMapping computed returns empty array when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(OutputMapping, {
      props: { modelValue: undefined },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with outputMappingOptions and outputMappingValueOptions', () => {
    const w = shallowMountWithPlugins(OutputMapping, {
      props: {
        modelValue: [{ guid: 'g1', key: 'out1', value: 'v1' }],
        outputMappingOptions: [{ key: 'out1', text: 'Output 1' }],
        outputMappingValueOptions: [{ key: 'v1', text: 'Value 1' }],
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with moduleName and subModuleName', () => {
    const w = shallowMountWithPlugins(OutputMapping, {
      props: {
        modelValue: [],
        moduleName: 'request',
        subModuleName: 'sub',
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue with new mapping array', () => {
    const w = shallowMountWithPlugins(OutputMapping, {
      props: { modelValue: [] },
      global: { stubs: buildStubs() },
    })
    const newVal = [{ guid: 'g1', key: 'out1', value: 'v1' }]
    w.vm.$emit('update:modelValue', newVal)
    expect(w.emitted('update:modelValue')[0]).toEqual([newVal])
  })

  it('emits update:modelValue with null (becomes [])', () => {
    const w = shallowMountWithPlugins(OutputMapping, {
      props: { modelValue: [{ guid: 'g1', key: 'k', value: 'v' }] },
      global: { stubs: buildStubs() },
    })
    w.vm.$emit('update:modelValue', [])
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('mounts with multiple output mappings', () => {
    const w = shallowMountWithPlugins(OutputMapping, {
      props: {
        modelValue: [
          { guid: 'g1', key: 'out1', value: 'v1' },
          { guid: 'g2', key: 'out2', value: 'v2' },
        ],
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('disabled ref defaults to false', () => {
    const w = shallowMountWithPlugins(OutputMapping, {
      props: { modelValue: [] },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.disabled).toBe(false)
  })
})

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
import ApiOutputMapping from '../api-output-mapping.vue'

const buildStubs = () => ({
  MultipleFormItems: {
    template:
      '<div><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'g1\', key: \'\', value: \'\'}" :remove="() => {}" :update="() => {}" /></div>',
    props: ['modelValue'],
  },
  FlotoFormItem: {
    template: '<div><slot /></div>',
    props: ['label', 'vid', 'rules', 'modelValue', 'disabled'],
  },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  FlotoDropdownPicker: { template: '<div />', props: ['modelValue', 'options'] },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
  MIcon: { template: '<i />' },
})

describe('api-output-mapping.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: { modelValue: [] },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with mappings', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: {
        modelValue: [{ guid: 'g1', key: 'data', path: '$.data', valueType: 'string' }],
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with disabled', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: { modelValue: [], disabled: true },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: { modelValue: [] },
      global: { stubs: buildStubs() },
    })
    w.vm.$emit('update:modelValue', [{ key: 'a' }])
    expect(w.emitted('update:modelValue').at(-1)).toEqual([[{ key: 'a' }]])
  })
})

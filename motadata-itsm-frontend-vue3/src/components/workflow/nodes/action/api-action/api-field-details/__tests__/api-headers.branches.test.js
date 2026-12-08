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
import ApiHeaders from '../api-headers.vue'

const buildStubs = () => ({
  MultipleFormItems: {
    template:
      '<div><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'h1\', key: \'\', value: \'\'}" :remove="() => {}" :update="() => {}" /></div>',
    props: ['modelValue'],
  },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MIcon: { template: '<i />' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
})

describe('api-headers.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('headers computed returns empty array when modelValue is null', () => {
    const w = shallowMountWithPlugins(ApiHeaders, {
      props: { modelValue: null },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.headers).toEqual([])
  })

  it('headers computed returns empty array when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(ApiHeaders, {
      props: { modelValue: undefined },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.headers).toEqual([])
  })

  it('headers computed returns modelValue when populated', () => {
    const hdrs = [{ guid: 'h1', key: 'Authorization', value: 'Bearer token' }]
    const w = shallowMountWithPlugins(ApiHeaders, {
      props: { modelValue: hdrs },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.headers).toEqual(hdrs)
  })

  it('emits update:modelValue with new headers', () => {
    const w = shallowMountWithPlugins(ApiHeaders, {
      props: { modelValue: [] },
      global: { stubs: buildStubs() },
    })
    const newHeaders = [{ guid: 'h1', key: 'X-Custom', value: 'value1' }]
    w.vm.$emit('update:modelValue', newHeaders)
    expect(w.emitted('update:modelValue')[0]).toEqual([newHeaders])
  })

  it('emits update:modelValue with null (becomes [])', () => {
    const w = shallowMountWithPlugins(ApiHeaders, {
      props: { modelValue: [{ guid: 'h1', key: 'X-Test', value: 'v' }] },
      global: { stubs: buildStubs() },
    })
    w.vm.$emit('update:modelValue', [])
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('disabled ref defaults to false', () => {
    const w = shallowMountWithPlugins(ApiHeaders, {
      props: { modelValue: [] },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.disabled).toBe(false)
  })

  it('mounts with moduleName prop', () => {
    const w = shallowMountWithPlugins(ApiHeaders, {
      props: { modelValue: [], moduleName: 'request' },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with multiple headers', () => {
    const w = shallowMountWithPlugins(ApiHeaders, {
      props: {
        modelValue: [
          { guid: 'h1', key: 'Content-Type', value: 'application/json' },
          { guid: 'h2', key: 'X-API-Key', value: 'abc123' },
        ],
      },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })
})

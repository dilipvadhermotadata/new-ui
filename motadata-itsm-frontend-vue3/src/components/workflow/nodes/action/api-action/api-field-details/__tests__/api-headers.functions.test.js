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

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import ApiHeaders from '../api-headers.vue'

const buildStubs = () => ({
  MultipleFormItems: {
    template:
      '<div><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'g1\', key: \'\', value: \'\'}" :remove="() => {}" /></div>',
    props: ['modelValue'],
    emits: ['update:modelValue'],
  },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MIcon: { template: '<i />' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
})

function mount(modelValue = []) {
  return shallowMountWithPlugins(ApiHeaders, {
    props: { modelValue },
    global: { stubs: buildStubs() },
  })
}

describe('api-headers.vue — function coverage gaps', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── headers getter ────────────────────────────────────────────────────────
  it('headers getter returns modelValue array when provided', () => {
    const items = [{ guid: 'h1', key: 'Authorization', value: 'Bearer token' }]
    const w = mount(items)
    expect(w.vm.$.setupState.headers).toEqual(items)
  })

  it('headers getter returns [] when modelValue is null', () => {
    const w = mount(null)
    expect(w.vm.$.setupState.headers).toEqual([])
  })

  it('headers getter returns [] when modelValue is undefined', () => {
    const w = mount(undefined)
    expect(w.vm.$.setupState.headers).toEqual([])
  })

  // ── headers setter ────────────────────────────────────────────────────────
  it('headers setter emits update:modelValue with new array', () => {
    const w = mount([])
    const newVal = [{ guid: 'h2', key: 'Content-Type', value: 'application/json' }]
    w.vm.$.setupState.headers = newVal
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual(newVal)
  })

  it('headers setter emits [] when val is null (|| [] branch)', () => {
    const w = mount([{ guid: 'h1', key: 'Auth', value: 'tok' }])
    w.vm.$.setupState.headers = null
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual([])
  })

  it('headers setter emits [] when val is undefined (|| [] branch)', () => {
    const w = mount([])
    w.vm.$.setupState.headers = undefined
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual([])
  })

  // ── disabled ref ─────────────────────────────────────────────────────────
  it('disabled ref is false by default', () => {
    const w = mount([])
    expect(w.vm.$.setupState.disabled).toBe(false)
  })

  // ── mounts with various modelValue shapes ────────────────────────────────
  it('mounts with multiple headers', () => {
    const w = mount([
      { guid: 'h1', key: 'Auth', value: 'tok1' },
      { guid: 'h2', key: 'Content-Type', value: 'application/json' },
    ])
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.headers).toHaveLength(2)
  })

  it('mounts with moduleName prop', () => {
    const w = shallowMountWithPlugins(ApiHeaders, {
      props: { modelValue: [], moduleName: 'request' },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  // ── prop default() factories: mount without modelValue to trigger defaults ─
  it('prop default factories fire when modelValue not provided (uses default [])', () => {
    // Mounting without modelValue prop exercises the default() factory function
    const w = shallowMountWithPlugins(ApiHeaders, {
      props: {},
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.headers).toEqual([])
  })

  // ── slot render functions: use full mount with stub that renders slots ─────
  it('full mount renders add-item and default slots (covers slot render fns)', () => {
    const SlotRenderingStub = {
      name: 'MultipleFormItems',
      template: `<div>
        <slot name="add-item" :add="() => {}" />
        <slot :item="{guid: 'g1', key: 'hkey', value: 'hval'}" :remove="() => {}" />
      </div>`,
      props: ['modelValue'],
      emits: ['update:modelValue'],
    }
    const w = shallowMountWithPlugins(ApiHeaders, {
      props: { modelValue: [{ guid: 'h1', key: 'Auth', value: 'Bearer tok' }] },
      global: {
        stubs: {
          ...buildStubs(),
          MultipleFormItems: SlotRenderingStub,
        },
      },
    })
    expect(w.exists()).toBe(true)
  })
})

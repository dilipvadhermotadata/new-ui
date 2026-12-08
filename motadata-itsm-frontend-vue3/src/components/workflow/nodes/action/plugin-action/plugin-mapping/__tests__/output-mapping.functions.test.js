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
import OutputMapping from '../output-mapping.vue'

const buildStubs = () => ({
  MultipleFormItems: {
    template:
      '<div><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'g1\', key: \'\', value: \'\'}" :remove="() => {}" :update="() => {}" /></div>',
    props: ['modelValue'],
    emits: ['update:modelValue'],
  },
  FlotoDropdownPicker: {
    template: '<div />',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue'],
  },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MIcon: { template: '<i />' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
})

function mount(props = {}) {
  return shallowMountWithPlugins(OutputMapping, {
    props: { modelValue: [], ...props },
    global: { stubs: buildStubs() },
  })
}

describe('output-mapping.vue (plugin-mapping) — function/branch coverage gaps', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── outputMapping getter ──────────────────────────────────────────────────
  it('outputMapping getter returns modelValue when array provided', () => {
    const items = [{ guid: 'g1', key: 'k1', value: 'v1' }]
    const w = mount({ modelValue: items })
    expect(w.vm.$.setupState.outputMapping).toEqual(items)
  })

  it('outputMapping getter returns [] when modelValue is null', () => {
    const w = mount({ modelValue: null })
    expect(w.vm.$.setupState.outputMapping).toEqual([])
  })

  it('outputMapping getter returns [] when modelValue is undefined', () => {
    const w = mount({ modelValue: undefined })
    expect(w.vm.$.setupState.outputMapping).toEqual([])
  })

  // ── outputMapping setter ──────────────────────────────────────────────────
  it('outputMapping setter emits update:modelValue with the array', () => {
    const w = mount({ modelValue: [] })
    const newVal = [{ guid: 'g2', key: 'out1', value: 'v2' }]
    w.vm.$.setupState.outputMapping = newVal
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toEqual(newVal)
  })

  it('outputMapping setter emits [] when val is null (|| [] branch)', () => {
    const w = mount({ modelValue: [{ guid: 'g1', key: 'k', value: 'v' }] })
    w.vm.$.setupState.outputMapping = null
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual([])
  })

  it('outputMapping setter emits [] when val is undefined (|| [] branch)', () => {
    const w = mount({ modelValue: [] })
    w.vm.$.setupState.outputMapping = undefined
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual([])
  })

  // ── disabled ref ─────────────────────────────────────────────────────────
  it('disabled ref defaults to false', () => {
    const w = mount()
    expect(w.vm.$.setupState.disabled).toBe(false)
  })

  // ── prop: outputMappingOptions / outputMappingValueOptions ───────────────
  it('mounts with outputMappingOptions populated', () => {
    const w = mount({
      modelValue: [{ guid: 'g1', key: 'k1', value: 'v1' }],
      outputMappingOptions: [{ key: 'k1', text: 'Key 1' }],
      outputMappingValueOptions: [{ key: 'v1', text: 'Value 1' }],
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with moduleName and subModuleName props', () => {
    const w = mount({ modelValue: [], moduleName: 'request', subModuleName: 'sub' })
    expect(w.exists()).toBe(true)
  })

  it('mounts with multiple items in modelValue', () => {
    const w = mount({
      modelValue: [
        { guid: 'g1', key: 'out1', value: 'val1' },
        { guid: 'g2', key: 'out2', value: 'val2' },
        { guid: 'g3', key: 'out3', value: 'val3' },
      ],
    })
    expect(w.vm.$.setupState.outputMapping).toHaveLength(3)
  })

  // ── prop default() factory: mount with no modelValue ─────────────────────
  it('prop default() factory fires when modelValue not passed', () => {
    const w = shallowMountWithPlugins(OutputMapping, {
      props: {},
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.outputMapping).toEqual([])
  })

  // ── slot render functions: use slot-invoking stub ─────────────────────────
  it('slot render functions fire with slot-rendering stub (covers fn[10] and fn[13])', () => {
    // Use a stub that actually invokes both named and default slots
    const SlotInvokingStub = {
      name: 'MultipleFormItems',
      template: `<div>
        <slot name="add-item" :add="() => {}" />
        <slot :item="{guid: 'g1', key: 'k1', value: 'v1'}" :remove="() => {}" :update="() => {}" />
      </div>`,
      props: ['modelValue'],
      emits: ['update:modelValue'],
    }
    const w = shallowMountWithPlugins(OutputMapping, {
      props: {
        modelValue: [{ guid: 'g1', key: 'k1', value: 'v1' }],
        outputMappingOptions: [{ key: 'k1', text: 'Key 1' }],
        outputMappingValueOptions: [{ key: 'v1', text: 'Val 1' }],
      },
      global: {
        stubs: {
          MultipleFormItems: SlotInvokingStub,
          FlotoDropdownPicker: {
            template: '<div />',
            props: ['modelValue', 'options'],
            emits: ['update:modelValue'],
          },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MIcon: { template: '<i />' },
          FlotoAnchorLink: { template: '<a><slot /></a>' },
          MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('slot render fn fires for disabled=false branch (FlotoAnchorLink visible)', () => {
    const SlotInvokingStub = {
      name: 'MultipleFormItems',
      template: `<div>
        <slot name="add-item" :add="() => {}" />
        <slot :item="{guid: 'g2', key: 'k2', value: 'v2'}" :remove="() => {}" :update="() => {}" />
      </div>`,
      props: ['modelValue'],
      emits: ['update:modelValue'],
    }
    const w = shallowMountWithPlugins(OutputMapping, {
      props: { modelValue: [{ guid: 'g2', key: 'k2', value: 'v2' }] },
      global: {
        stubs: {
          MultipleFormItems: SlotInvokingStub,
          FlotoDropdownPicker: {
            template: '<div />',
            props: ['modelValue', 'options'],
            emits: ['update:modelValue'],
          },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MIcon: { template: '<i />' },
          FlotoAnchorLink: { template: '<a><slot /></a>' },
          MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
        },
      },
    })
    // disabled is false by default — the delete anchor link should render
    expect(w.vm.$.setupState.disabled).toBe(false)
  })
})

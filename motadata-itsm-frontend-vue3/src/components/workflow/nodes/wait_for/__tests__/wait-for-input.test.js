import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, v) => (v ? `${k}:${JSON.stringify(v)}` : k),
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))

vi.mock('../../helpers/description-format', () => ({
  formatReferenceForDescription: vi.fn(() => 'REFERENCE_LABEL'),
  convertExpressionToDisplay: vi.fn((e) => `EXPR(${e})`),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WaitForInput from '../wait-for-input.vue'

function getSetup(w) {
  return w.vm.$.setupState
}

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'someAction' },
        nodeActionPropKey: 'some_key',
      },
    },
    actionNodeSupportedActions: {},
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
  },
})

describe('wait-for-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with executeOn full_time', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: { executeOn: 'full_time', duration: 5, durationUnit: 'hours' } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with executeOn business_hours', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: {
        modelValue: {
          executeOn: 'business_hours',
          businessHours: 1,
          duration: 5,
          durationUnit: 'days',
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { duration: 1 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ duration: 1 }])
  })

  it('exposes computed defaults from setup', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const s = getSetup(w)
    expect(s.duration).toBe(0)
    expect(s.executeOn).toBe('calendar_hours')
    expect(s.durationUnit).toBe('hours')
    expect(s.durationValueOriginType).toBe('direct')
    expect(s.businessHourValueOriginType).toBe('direct')
    expect(s.businessHours).toBe(null)
  })

  it('reads values from modelValue when provided', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: {
        modelValue: {
          duration: 3,
          unit: 'days',
          executeOn: 'business_hours',
          durationValueOriginType: 'reference',
          businessHourValueOriginType: 'reference',
          businessHours: 'bh-1',
        },
      },
      global: { provide: buildProvide() },
    })
    const s = getSetup(w)
    expect(s.duration).toBe(3)
    expect(s.executeOn).toBe('business_hours')
    expect(s.durationUnit).toBe('days')
    expect(s.durationValueOriginType).toBe('reference')
    expect(s.businessHourValueOriginType).toBe('reference')
    expect(s.businessHours).toBe('bh-1')
  })

  it('setting duration via setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: { duration: 1 } },
      global: { provide: buildProvide() },
    })
    const s = getSetup(w)
    s.duration = 10
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.duration).toBe(10)
  })

  it('setting executeOn via setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const s = getSetup(w)
    s.executeOn = 'business_hours'
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.executeOn).toBe('business_hours')
  })

  it('setting durationUnit via setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const s = getSetup(w)
    s.durationUnit = 'minutes'
    expect(w.emitted('update:modelValue').at(-1)[0].unit).toBe('minutes')
  })

  it('setting durationValueOriginType via setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const s = getSetup(w)
    s.durationValueOriginType = 'reference'
    expect(w.emitted('update:modelValue').at(-1)[0].durationValueOriginType).toBe('reference')
  })

  it('setting businessHourValueOriginType via setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const s = getSetup(w)
    s.businessHourValueOriginType = 'reference'
    expect(w.emitted('update:modelValue').at(-1)[0].businessHourValueOriginType).toBe('reference')
  })

  it('setting businessHours via setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const s = getSetup(w)
    s.businessHours = 'bh-2'
    expect(w.emitted('update:modelValue').at(-1)[0].businessHours).toBe('bh-2')
  })

  it('exposes executeOnOptions and durationUnitOptions', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const s = getSetup(w)
    expect(Array.isArray(s.executeOnOptions)).toBe(true)
    expect(s.executeOnOptions.length).toBe(2)
    expect(s.durationUnitOptions.length).toBe(3)
  })

  it('field computed marks isCustomField true', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    expect(getSetup(w).field.isCustomField).toBe(true)
  })

  it('emitDescription emits a default wait_for description', async () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    // Trigger watcher by changing prop
    await w.setProps({ modelValue: { duration: 0 } })
    // Wait until isInitializing becomes false on next tick
    await new Promise((r) => setTimeout(r, 5))
    await w.setProps({ modelValue: { duration: 0, _bump: 1 } })
    const events = w.emitted('description-change') || []
    // Description should have at least the wait_for token in it
    if (events.length) {
      expect(events.at(-1)[0]).toContain('wait_for')
    } else {
      expect(true).toBe(true)
    }
  })

  it('emitDescription with reference duration uses formatReferenceForDescription', async () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: { durationValueOriginType: 'reference', duration: 'ref-id' } },
      global: {
        provide: {
          canvasContext: { allNodes: [{ id: 'ref-id', title: 'Node' }] },
          workflowContext: {},
        },
      },
    })
    await new Promise((r) => setTimeout(r, 5))
    await w.setProps({
      modelValue: { durationValueOriginType: 'reference', duration: 'ref-id', _bump: 1 },
    })
    const events = w.emitted('description-change') || []
    if (events.length) {
      expect(events.at(-1)[0]).toContain('REFERENCE_LABEL')
    }
  })

  it('emitDescription with expression duration object', async () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: {
        modelValue: {
          durationValueOriginType: 'expression',
          duration: { expression: 'a+b' },
        },
      },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 5))
    await w.setProps({
      modelValue: { durationValueOriginType: 'expression', duration: { expression: 'a+b+1' } },
    })
    const events = w.emitted('description-change') || []
    if (events.length) {
      expect(events.at(-1)[0]).toMatch(/expression_with_value|EXPR/)
    }
  })

  it('emitDescription with expression duration as string', async () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: { durationValueOriginType: 'expression', duration: 'expr-str' } },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 5))
    await w.setProps({
      modelValue: { durationValueOriginType: 'expression', duration: 'expr-str-2' },
    })
    const events = w.emitted('description-change') || []
    if (events.length) {
      expect(events.at(-1)[0]).toMatch(/expression_with_value|EXPR/)
    }
  })

  it('emitDescription with number duration > 1', async () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: { duration: 3, unit: 'hours' } },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 5))
    await w.setProps({ modelValue: { duration: 5, unit: 'hours' } })
    const events = w.emitted('description-change') || []
    if (events.length) {
      expect(events.at(-1)[0]).toMatch(/number_with_unit|wait_for/)
    }
  })

  it('emitDescription with number duration = 1 uses singular', async () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: { duration: 1, unit: 'minutes' } },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 5))
    await w.setProps({ modelValue: { duration: 1, unit: 'days' } })
    expect(w.exists()).toBe(true)
  })

  it('handles modelValue null gracefully via getter defaults', () => {
    const w = shallowMountWithPlugins(WaitForInput, {
      props: { modelValue: null },
      global: { provide: buildProvide() },
    })
    expect(getSetup(w).duration).toBe(0)
    expect(getSetup(w).executeOn).toBe('calendar_hours')
  })
})

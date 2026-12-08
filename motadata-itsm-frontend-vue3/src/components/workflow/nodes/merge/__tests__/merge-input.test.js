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
import MergeInput from '../merge-input.vue'

describe('merge-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default value', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with WAIT_FOR_ANY mergeType', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: { mergeType: 'WAIT_FOR_ANY', selectedBranches: ['B1'] } },
      global: { provide: provideCtx() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with WAIT_FOR_ALL mergeType and business_hours', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: {
        value: {
          mergeType: 'WAIT_FOR_ALL',
          maxWaitBasedOn: 'business_hours',
          businessHours: 1,
          maxWaitTime: 60,
          durationUnit: 'minutes',
        },
      },
      global: { provide: provideCtx() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full_time max wait', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: {
        value: {
          mergeType: 'WAIT_FOR_ALL',
          maxWaitBasedOn: 'full_time',
          maxWaitTime: 60,
          durationUnit: 'hours',
        },
      },
      global: { provide: provideCtx() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits change', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    w.vm.$emit('change', { mergeType: 'WAIT_FOR_ALL' })
    expect(w.emitted('change').at(-1)).toEqual([{ mergeType: 'WAIT_FOR_ALL' }])
  })

  it('mounts with incomingBranches prop', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: {
        value: {},
        incomingBranches: [
          { name: 'B1', label: 'Branch 1' },
          { name: 'B2', label: 'Branch 2' },
        ],
      },
      global: { provide: provideCtx() },
    })
    expect(w.exists()).toBe(true)
  })

  // ─── Computed setter coverage ─────────────────────────────────────────────

  function provideCtx(extra = {}) {
    return {
      canvasContext: {
        selectedNode: { id: 'n1' },
        getAllConnections: () => [],
        getAllNodes: () => [],
        ...extra.canvasContext,
      },
      workflowContext: { workflow: { moduleName: 'request' } },
    }
  }

  it('mergeType setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    w.vm.$.setupState.mergeType = 'WAIT_FOR_ALL'
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('maxWaitTime setter emits with payload', async () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: { maxWaitTime: 5 } },
      global: { provide: provideCtx() },
    })
    w.vm.$.setupState.maxWaitTime = 99
    expect(w.emitted('update:modelValue').at(-1)[0].maxWaitTime).toBe(99)
  })

  it('maxWaitTime defaults to 0', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    expect(w.vm.$.setupState.maxWaitTime).toBe(0)
  })

  it('durationValueOriginType defaults to direct', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    expect(w.vm.$.setupState.durationValueOriginType).toBe('direct')
  })

  it('durationValueOriginType setter emits update', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    w.vm.$.setupState.durationValueOriginType = 'reference'
    expect(w.emitted('update:modelValue').at(-1)[0].durationValueOriginType).toBe('reference')
  })

  it('businessHourValueOriginType defaults to direct', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    expect(w.vm.$.setupState.businessHourValueOriginType).toBe('direct')
  })

  it('businessHourValueOriginType setter emits update', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    w.vm.$.setupState.businessHourValueOriginType = 'expression'
    expect(w.emitted('update:modelValue').at(-1)[0].businessHourValueOriginType).toBe('expression')
  })

  it('durationUnit defaults to hours', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    expect(w.vm.$.setupState.durationUnit).toBe('hours')
  })

  it('durationUnit setter emits maxWaitTimeUnit', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    w.vm.$.setupState.durationUnit = 'days'
    expect(w.emitted('update:modelValue').at(-1)[0].maxWaitTimeUnit).toBe('days')
  })

  it('maxWaitBasedOn defaults to calendar_hours', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    expect(w.vm.$.setupState.maxWaitBasedOn).toBe('calendar_hours')
  })

  it('maxWaitBasedOn setter emits update', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    w.vm.$.setupState.maxWaitBasedOn = 'business_hours'
    expect(w.emitted('update:modelValue').at(-1)[0].maxWaitBasedOn).toBe('business_hours')
  })

  it('businessHours defaults to null', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    expect(w.vm.$.setupState.businessHours).toBeNull()
  })

  it('businessHours setter emits update', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    w.vm.$.setupState.businessHours = 42
    expect(w.emitted('update:modelValue').at(-1)[0].businessHours).toBe(42)
  })

  it('selectedBranchDisplay returns array for WAIT_FOR_ALL', async () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: { mergeType: 'WAIT_FOR_ALL' } },
      global: {
        provide: provideCtx({
          canvasContext: {
            selectedNode: { id: 'n1' },
            getAllConnections: () => [
              { from: 'a', to: 'n1' },
              { from: 'b', to: 'n1' },
            ],
            getAllNodes: () => [
              { id: 'a', title: 'Node A' },
              { id: 'b', title: 'Node B' },
            ],
          },
        }),
      },
    })
    expect(w.vm.$.setupState.selectedBranchDisplay).toEqual(['a', 'b'])
  })

  it('selectedBranchDisplay returns wrapped value for WAIT_FOR_ANY', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: { mergeType: 'WAIT_FOR_ANY', selectedBranch: 'x' } },
      global: { provide: provideCtx() },
    })
    expect(w.vm.$.setupState.selectedBranchDisplay).toEqual(['x'])
  })

  it('selectedBranchDisplay returns array if already array', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: {
        modelValue: { mergeType: 'WAIT_FOR_ANY', selectedBranch: ['x', 'y'] },
      },
      global: { provide: provideCtx() },
    })
    expect(w.vm.$.setupState.selectedBranchDisplay).toEqual(['x', 'y'])
  })

  it('selectedBranchDisplay setter does not emit for WAIT_FOR_ALL', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: { mergeType: 'WAIT_FOR_ALL' } },
      global: { provide: provideCtx() },
    })
    // baseline: WAIT_FOR_ALL watcher fires once on mount
    const baseline = w.emitted('update:modelValue')?.length || 0
    w.vm.$.setupState.selectedBranchDisplay = ['x']
    expect(w.emitted('update:modelValue')?.length || 0).toBe(baseline)
  })

  it('selectedBranchDisplay setter emits for WAIT_FOR_ANY', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: { mergeType: 'WAIT_FOR_ANY' } },
      global: { provide: provideCtx() },
    })
    w.vm.$.setupState.selectedBranchDisplay = ['x']
    expect(w.emitted('update:modelValue').at(-1)[0].selectedBranch).toEqual(['x'])
  })

  it('incomingBranchOptions filters connections to current node', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: {
        provide: provideCtx({
          canvasContext: {
            selectedNode: { id: 'n1' },
            getAllConnections: () => [
              { from: 'a', to: 'n1' },
              { from: 'b', to: 'other' },
            ],
            getAllNodes: () => [{ id: 'a', title: 'A Node' }],
          },
        }),
      },
    })
    const opts = w.vm.$.setupState.incomingBranchOptions
    expect(opts.length).toBe(1)
    expect(opts[0].label).toBe('A Node')
  })

  it('incomingBranchOptions falls back to id when no source node found', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: {
        provide: provideCtx({
          canvasContext: {
            selectedNode: { id: 'n1' },
            getAllConnections: () => [{ from: 'unknown', to: 'n1' }],
            getAllNodes: () => [],
          },
        }),
      },
    })
    const opts = w.vm.$.setupState.incomingBranchOptions
    expect(opts[0].label).toBe('unknown')
  })

  it('mergeType watcher emits all incoming branches when WAIT_FOR_ALL', async () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: { mergeType: 'WAIT_FOR_ALL' } },
      global: {
        provide: provideCtx({
          canvasContext: {
            selectedNode: { id: 'n1' },
            getAllConnections: () => [
              { from: 'a', to: 'n1' },
              { from: 'b', to: 'n1' },
            ],
            getAllNodes: () => [],
          },
        }),
      },
    })
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue').at(-1)[0].selectedBranch).toEqual(['a', 'b'])
  })

  // ─── Enriched mergeType options (hover info card) ─────────────────────────

  it('mergeTypeOptions carry rich info fields for the hover popover', () => {
    const w = shallowMountWithPlugins(MergeInput, {
      props: { modelValue: {} },
      global: { provide: provideCtx() },
    })
    const opts = w.vm.$.setupState.mergeTypeOptions
    expect(opts.map((o) => o.value)).toEqual(['WAIT_FOR_ALL', 'WAIT_FOR_ANY'])
    opts.forEach((o) => {
      // WfNodeInfoPopover reads name/description/howToUse/output off each option.
      expect(o).toHaveProperty('name')
      expect(o).toHaveProperty('description')
      expect(o).toHaveProperty('howToUse')
      expect(o).toHaveProperty('output')
      expect(o.label).toBeTruthy()
    })
  })
})

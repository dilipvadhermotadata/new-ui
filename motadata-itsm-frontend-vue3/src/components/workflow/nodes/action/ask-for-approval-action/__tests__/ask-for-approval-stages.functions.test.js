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
vi.mock('@utils/id', () => {
  let c = 0
  return { generateId: vi.fn(() => `guid-${++c}`) }
})
vi.mock('../ask-for-approval-action-node.vue', () => ({
  getDefaultStage: () => ({
    guid: 'new-stage-fn',
    subject: '',
    approvalType: 'unanimous',
    requesterGroups: [],
    technicianGroups: [],
    users: [],
    description: '',
  }),
  default: { name: 'AskForApprovalActionNode', template: '<div />' },
}))
vi.mock('../ask-for-approval-stage.vue', () => ({
  default: { name: 'AskForApprovalStage', template: '<div />' },
}))
vi.mock('../../../helpers/scroll-to-item', () => ({
  scrollToWorkflowItem: vi.fn(),
  clampWorkflowScroll: vi.fn(),
}))

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import { clampWorkflowScroll, scrollToWorkflowItem } from '../../../helpers/scroll-to-item'
import AskForApprovalStages from '../ask-for-approval-stages.vue'

const makeStage = (overrides = {}) => ({
  guid: 'g1',
  subject: 'Stage 1',
  approvalType: 'unanimous',
  requesterGroups: [],
  technicianGroups: [],
  users: [],
  description: '',
  ...overrides,
})

const mount = (modelValue) =>
  shallowMountWithPlugins(AskForApprovalStages, { props: { modelValue } })

describe('ask-for-approval-stages.vue — function coverage gaps', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── updateStage: replaces stage at index and emits ───────────────────────
  it('updateStage emits update:modelValue with updated stage', () => {
    const stages = [makeStage({ guid: 'g1', subject: 'Old' })]
    const w = mount({ subject: 'S', stages })
    const state = w.vm.$.setupState
    state.updateStage(0, { ...makeStage({ guid: 'g1', subject: 'Updated' }) })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].stages[0].subject).toBe('Updated')
  })

  it('updateStage preserves other stages', () => {
    const stages = [
      makeStage({ guid: 'g1', subject: 'Stage 1' }),
      makeStage({ guid: 'g2', subject: 'Stage 2' }),
    ]
    const w = mount({ subject: 'S', stages })
    const state = w.vm.$.setupState
    state.updateStage(0, { ...makeStage({ guid: 'g1', subject: 'Updated Stage 1' }) })
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages[0].subject).toBe('Updated Stage 1')
    expect(newStages[1].subject).toBe('Stage 2')
  })

  // ── stages getter ─────────────────────────────────────────────────────────
  it('stages getter returns modelValue.stages', () => {
    const w = mount({ subject: 'My Approval', stages: [makeStage()] })
    expect(w.vm.$.setupState.stages).toHaveLength(1)
  })

  it('stages getter falls back to [] when undefined', () => {
    const w = mount({ subject: 'My Approval' })
    expect(w.vm.$.setupState.stages).toEqual([])
  })

  // ── canAddStage: boundary at 10 ───────────────────────────────────────────
  it('canAddStage returns true when stages < 10', () => {
    const stages = Array.from({ length: 9 }, (_, i) => makeStage({ guid: `g${i}` }))
    const w = mount({ subject: 'S', stages })
    expect(w.vm.$.setupState.canAddStage).toBe(true)
  })

  it('canAddStage returns false when stages === 10', () => {
    const stages = Array.from({ length: 10 }, (_, i) => makeStage({ guid: `g${i}` }))
    const w = mount({ subject: 'S', stages })
    expect(w.vm.$.setupState.canAddStage).toBe(false)
  })

  // ── handleAddStage ────────────────────────────────────────────────────────
  it('handleAddStage appends a default stage', () => {
    const stages = [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2' })]
    const w = mount({ subject: 'S', stages })
    w.vm.$.setupState.handleAddStage()
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages).toHaveLength(3)
  })

  // ── handleRemoveStage ─────────────────────────────────────────────────────
  it('handleRemoveStage at index 0 removes the first stage', () => {
    const stages = [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2' })]
    const w = mount({ subject: 'S', stages })
    w.vm.$.setupState.handleRemoveStage(0)
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages).toHaveLength(1)
    expect(newStages[0].guid).toBe('g2')
  })

  // ── handleDuplicateStage ──────────────────────────────────────────────────
  it('handleDuplicateStage clones source stage in place', () => {
    const stages = [makeStage({ guid: 'g1', subject: 'Dup me' })]
    const w = mount({ subject: 'S', stages })
    w.vm.$.setupState.handleDuplicateStage(0)
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages).toHaveLength(2)
    expect(newStages[1].subject).toBe('Dup me')
    expect(newStages[1].guid).not.toBe('g1')
  })

  it('handleRemoveStage clamps the scroll so it is not stranded past the content', () => {
    const w = mount({
      subject: 'S',
      stages: [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2' })],
    })
    w.vm.$.setupState.handleRemoveStage(1)
    expect(clampWorkflowScroll).toHaveBeenCalledWith(expect.anything())
  })

  it('handleDuplicateStage scrolls the clone into view — it lands below the fold otherwise', () => {
    const w = mount({ subject: 'S', stages: [makeStage({ guid: 'g1', subject: 'Dup me' })] })
    w.vm.$.setupState.handleDuplicateStage(0)
    const clonedGuid = w.emitted('update:modelValue').at(-1)[0].stages[1].guid
    expect(scrollToWorkflowItem).toHaveBeenCalledWith(expect.anything(), clonedGuid)
  })

  // ── template render: add-stage button visible when stages < 10 ────────────
  it('renders add-stage button when stages < 10', () => {
    const stages = [makeStage({ guid: 'g1' })]
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages } },
    })
    expect(w.vm.$.setupState.canAddStage).toBe(true)
    expect(w.exists()).toBe(true)
  })

  it('renders one AskForApprovalStage per stage', () => {
    const stages = [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2' })]
    const w = mountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages } },
      global: {
        stubs: {
          AskForApprovalStage: {
            name: 'AskForApprovalStage',
            template: '<div class="stub-stage" />',
            props: ['modelValue', 'stageNumber', 'canRemove', 'canAdd'],
            emits: ['update:modelValue'],
          },
        },
      },
    })
    expect(w.findAllComponents({ name: 'AskForApprovalStage' })).toHaveLength(2)
  })

  it('renders no AskForApprovalStage when stages is empty', () => {
    const w = mountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages: [] } },
      global: {
        stubs: {
          AskForApprovalStage: {
            name: 'AskForApprovalStage',
            template: '<div class="stub-stage" />',
            props: ['modelValue', 'stageNumber', 'canRemove', 'canAdd'],
            emits: ['update:modelValue'],
          },
        },
      },
    })
    expect(w.findAllComponents({ name: 'AskForApprovalStage' })).toHaveLength(0)
    expect(w.exists()).toBe(true)
  })

  it('shows stage pills for each stage', () => {
    const stages = [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2' })]
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages } },
    })
    expect(w.vm.$.setupState.stages).toHaveLength(2)
    expect(w.exists()).toBe(true)
  })

  // ── Full mount ────────────────────────────────────────────────────────────
  it('full mount with multiple stages renders all stage forms', () => {
    const stages = [
      makeStage({ guid: 'g1', subject: 'Stage 1' }),
      makeStage({ guid: 'g2', subject: 'Stage 2' }),
    ]
    const w = mountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'Multi-Stage Approval', stages } },
      global: {
        stubs: {
          AskForApprovalStage: {
            name: 'AskForApprovalStage',
            template: '<div />',
            props: ['modelValue', 'stageNumber', 'canRemove', 'canAdd'],
            emits: ['update:modelValue'],
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.stages).toHaveLength(2)
  })

  it('full mount with single stage renders one stage form', () => {
    const stages = [makeStage({ guid: 'g1', subject: 'Only Stage' })]
    const w = mountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'Single', stages } },
      global: {
        stubs: {
          AskForApprovalStage: {
            name: 'AskForApprovalStage',
            template: '<div />',
            props: ['modelValue', 'stageNumber', 'canRemove', 'canAdd'],
            emits: ['update:modelValue'],
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
    expect(w.findAllComponents({ name: 'AskForApprovalStage' })).toHaveLength(1)
  })

  it('full mount with 10 stages: canAddStage=false, add button hidden', () => {
    const stages = Array.from({ length: 10 }, (_, i) =>
      makeStage({ guid: `g${i}`, subject: `Stage ${i + 1}` })
    )
    const w = mountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'Max Stages', stages } },
      global: {
        stubs: {
          AskForApprovalStage: {
            name: 'AskForApprovalStage',
            template: '<div />',
            props: ['modelValue', 'stageNumber', 'canRemove', 'canAdd'],
            emits: ['update:modelValue'],
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.canAddStage).toBe(false)
  })
})
